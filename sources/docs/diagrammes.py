"""Schémas de fonctionnement générés en SVG à partir d'une description texte.

Bloc "seq" (diagramme de séquence) :
    participants: Client, Serveur
    Client -> Serveur: GET /commandes/1        (flèche pleine : requête)
    Serveur --> Client: 200 OK                 (flèche pointillée : réponse)
    Client ->> Serveur: message                (flèche ouverte : envoi asynchrone)
    note Client: texte                          (note sous un participant)
    note Client..Serveur: texte                 (note sur plusieurs participants)
    bloc: texte                                 (barre de séparation pleine largeur)
Bloc "flux" (graphe orienté gauche -> droite) :
    A -> B : étiquette
    B -> C ; B -> D
"""
import html, re

ESC = html.escape
POLICE = "Noto Sans, DejaVu Sans, sans-serif"
ENCRE = "#1d2b3a"; ACCENT = "#1f5f8b"; DOUX = "#e8eef4"; NOTE = "#fff6d6"

def _largeur_texte(t, taille=12):
    return len(t) * taille * 0.56

def seq(source):
    lignes = [l.strip() for l in source.strip().splitlines() if l.strip()]
    parts = [p.strip() for p in lignes[0].split(':', 1)[1].split(',')]
    etapes = []
    for l in lignes[1:]:
        m = re.match(r'^note\s+([^:]+):\s*(.*)$', l)
        if m:
            cibles = [c.strip() for c in m.group(1).split('..')]
            etapes.append(('note', cibles, m.group(2))); continue
        m = re.match(r'^bloc:\s*(.*)$', l)
        if m: etapes.append(('bloc', None, m.group(1))); continue
        m = re.match(r'^(.+?)\s*(-->|->>|->)\s*(.+?)\s*:\s*(.*)$', l)
        if not m: raise ValueError(f'ligne de séquence illisible : {l}')
        etapes.append(('msg', (m.group(1).strip(), m.group(2), m.group(3).strip()), m.group(4)))
    # espacement des colonnes selon les étiquettes
    esp = 150
    for t, d, txt in etapes:
        if t == 'msg':
            i, j = parts.index(d[0]), parts.index(d[2])
            if i != j: esp = max(esp, _largeur_texte(txt) / abs(i - j) + 30)
    esp = min(esp, 260)
    marge = 80
    for t, d, txt in etapes:
        if t == 'note':
            demi = max(60 * (len(d) > 1) + esp * (parts.index(d[-1]) - parts.index(d[0])) / 2, _largeur_texte(txt, 11) / 2 + 8)
            marge = max(marge, demi + 12 - esp * min(parts.index(d[0]), len(parts) - 1 - parts.index(d[-1])))
    X = {p: marge + k * esp for k, p in enumerate(parts)}
    W = int(marge * 2 + esp * (len(parts) - 1))
    y = 60; corps = []
    for t, d, txt in etapes:
        if t == 'msg':
            a, fl, b = d
            x1, x2 = X[a], X[b]
            pointille = 'stroke-dasharray="5 4"' if fl == '-->' else ''
            if a == b:
                corps.append(f'<path d="M{x1} {y} h40 v18 h-40" fill="none" stroke="{ENCRE}" stroke-width="1.4" marker-end="url(#pf)"/>')
                corps.append(f'<text x="{x1+46}" y="{y+13}" font-size="12">{ESC(txt)}</text>')
                y += 40; continue
            marq = 'url(#po)' if fl == '->>' else 'url(#pf)'
            sens = 1 if x2 > x1 else -1
            corps.append(f'<line x1="{x1}" y1="{y}" x2="{x2 - sens*2}" y2="{y}" stroke="{ENCRE}" stroke-width="1.4" {pointille} marker-end="{marq}"/>')
            corps.append(f'<text x="{(x1+x2)/2}" y="{y-6}" font-size="12" text-anchor="middle">{ESC(txt)}</text>')
            y += 34
        elif t == 'note':
            xs = [X[c] for c in d]
            x0, x1 = min(xs) - 60, max(xs) + 60
            w = max(x1 - x0, _largeur_texte(txt, 11) + 16)
            cx = (min(xs) + max(xs)) / 2
            corps.append(f'<rect x="{cx - w/2}" y="{y-14}" width="{w}" height="22" fill="{NOTE}" stroke="#c9a227" stroke-width="0.8"/>')
            corps.append(f'<text x="{cx}" y="{y+1}" font-size="11" text-anchor="middle" font-style="italic">{ESC(txt)}</text>')
            y += 32
        else:
            corps.append(f'<rect x="10" y="{y-13}" width="{W-20}" height="20" fill="{DOUX}"/>')
            corps.append(f'<text x="{W/2}" y="{y+1}" font-size="11" text-anchor="middle" font-weight="bold" fill="{ACCENT}">{ESC(txt)}</text>')
            y += 30
    H = y + 6
    tetes = []
    for p, x in X.items():
        w = max(90, _largeur_texte(p, 12) + 20)
        tetes.append(f'<rect x="{x-w/2}" y="8" width="{w}" height="26" rx="4" fill="{ACCENT}"/>'
                     f'<text x="{x}" y="25" font-size="12" fill="#fff" text-anchor="middle" font-weight="bold">{ESC(p)}</text>'
                     f'<line x1="{x}" y1="34" x2="{x}" y2="{H}" stroke="#9aa9b8" stroke-width="1" stroke-dasharray="2 3"/>')
    return _svg(W, H, ''.join(tetes) + ''.join(corps))

def flux(source):
    aretes = []
    for l in source.strip().splitlines():
        for morceau in l.split(';'):
            morceau = morceau.strip()
            if not morceau: continue
            m = re.match(r'^(.*?)\s*:\s*([^:>]*)$', morceau) if ' : ' in morceau else None
            etiquette = ''
            if m and '->' in m.group(1): morceau, etiquette = m.group(1), m.group(2).strip()
            noeuds = [n.strip() for n in morceau.split('->')]
            for a, b in zip(noeuds, noeuds[1:]): aretes.append((a, b, etiquette))
    ordre = []
    for a, b, _ in aretes:
        for n in (a, b):
            if n not in ordre: ordre.append(n)
    niveau = {n: 0 for n in ordre}
    for _ in ordre:
        for a, b, _e in aretes: niveau[b] = max(niveau[b], niveau[a] + 1)
    colonnes = {}
    for n in ordre: colonnes.setdefault(niveau[n], []).append(n)
    largeur_noeud = {n: max(100, _largeur_texte(n, 12) + 24) for n in ordre}
    pas_x = max(largeur_noeud.values()) + 70
    hmax = max(len(v) for v in colonnes.values())
    pas_y = 56
    H = 30 + hmax * pas_y
    W = int(40 + pas_x * (max(colonnes) + 1) - 70 + 20)
    pos = {}
    for c, ns in colonnes.items():
        decal = (hmax - len(ns)) * pas_y / 2
        for k, n in enumerate(ns): pos[n] = (30 + c * pas_x + largeur_noeud[n] / 2, 30 + decal + k * pas_y + 10)
    corps = []
    for a, b, e in aretes:
        (xa, ya), (xb, yb) = pos[a], pos[b]
        x1 = xa + largeur_noeud[a] / 2; x2 = xb - largeur_noeud[b] / 2 - 3
        corps.append(f'<line x1="{x1}" y1="{ya}" x2="{x2}" y2="{yb}" stroke="{ENCRE}" stroke-width="1.4" marker-end="url(#pf)"/>')
        if e: corps.append(f'<text x="{(x1+x2)/2}" y="{(ya+yb)/2-6}" font-size="11" text-anchor="middle" fill="{ACCENT}">{ESC(e)}</text>')
    for n, (x, yy) in pos.items():
        w = largeur_noeud[n]
        corps.append(f'<rect x="{x-w/2}" y="{yy-15}" width="{w}" height="30" rx="5" fill="{DOUX}" stroke="{ACCENT}" stroke-width="1.2"/>'
                     f'<text x="{x}" y="{yy+4}" font-size="12" text-anchor="middle">{ESC(n)}</text>')
    return _svg(W, H, ''.join(corps))

import itertools
_compteur = itertools.count(1)

def _svg(W, H, contenu):
    k = next(_compteur)
    contenu = contenu.replace("url(#pf)", f"url(#pf{k})").replace("url(#po)", f"url(#po{k})")
    defs = (f'<defs><marker id="pf{k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">'
            f'<path d="M0 0 L10 5 L0 10 z" fill="{ENCRE}"/></marker>'
            f'<marker id="po{k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto">'
            f'<path d="M0 0 L10 5 L0 10" fill="none" stroke="{ENCRE}" stroke-width="1.5"/></marker></defs>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" '
            f'font-family="{POLICE}" fill="{ENCRE}" role="img">{defs}{contenu}</svg>')
