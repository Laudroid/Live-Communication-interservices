#!/usr/bin/env python3
"""Construit les PDF du kit à partir des sources Markdown de docs/src.
Usage : python3 build.py [fichier.md ...]   (sans argument : tous les fichiers)"""
import re, sys, glob, os, json
import markdown
from weasyprint import HTML, CSS
import diagrammes

ICI = os.path.dirname(os.path.abspath(__file__))
SORTIE = os.path.join(ICI, 'pdf')

def lire(chemin):
    texte = open(chemin, encoding='utf-8').read()
    meta = {}
    m = re.match(r'^---\n(.*?)\n---\n', texte, re.S)
    if m:
        for l in m.group(1).splitlines():
            if ':' in l:
                k, v = l.split(':', 1); meta[k.strip()] = v.strip()
        texte = texte[m.end():]
    return meta, texte

def schemas(texte):
    def remplacer(m):
        genre, legende, corps = m.group(1), (m.group(2) or '').strip(), m.group(3)
        svg = diagrammes.seq(corps) if genre == 'seq' else diagrammes.flux(corps)
        leg = f'<div class="legende">{legende}</div>' if legende else ''
        return f'\n<div class="schema">{svg}{leg}</div>\n'
    return re.sub(r'```(seq|flux)(?:[ \t]+([^\n]*))?\n(.*?)```', remplacer, texte, flags=re.S)

def encadres(texte):
    # ::: encadre / ::: attention ... :::
    def r(m):
        contenu = markdown.markdown(m.group(2), extensions=['extra', 'codehilite'], extension_configs={'codehilite': {'guess_lang': False}})
        return f'\n<div class="{m.group(1)}">{contenu}</div>\n'
    return re.sub(r'^::: (encadre|attention)\n(.*?)^:::\s*$', r, texte, flags=re.S | re.M)

LANGAGES = {'.ts': 'typescript', '.mjs': 'javascript', '.proto': 'protobuf', '.yml': 'yaml', '.sh': 'bash', '.json': 'json', '.html': 'html', '.txt': 'text'}

def inclusions(texte):
    # ligne '<<< chemin/relatif/au/kit' : insère le fichier tel quel dans un bloc de code
    racine = os.path.dirname(ICI)
    def r(m):
        chemin = os.path.join(racine, m.group(1).strip())
        contenu = open(chemin, encoding='utf-8').read().rstrip()
        lang = LANGAGES.get(os.path.splitext(chemin)[1], 'text')
        return f'**Fichier `{m.group(1).strip()}`**\n\n```{lang}\n{contenu}\n```\n'
    return re.sub(r'^<<< (.+)$', r, texte, flags=re.M)

def construire(chemin):
    meta, texte = lire(chemin)
    texte = encadres(schemas(inclusions(texte)))
    md = markdown.Markdown(extensions=['extra', 'codehilite', 'toc', 'sane_lists'],
                           extension_configs={'codehilite': {'guess_lang': False, 'css_class': 'codehilite'},
                                              'toc': {'toc_depth': '1-2', 'title': 'Sommaire'}})
    corps = md.convert(texte)
    formateur = meta.get('public', '').lower().startswith('formateur')
    bandeau = '<div class="formateur-bandeau">DOCUMENT FORMATEUR - NE PAS DISTRIBUER AUX APPRENANTS</div>' if formateur else ''
    sommaire = md.toc if meta.get('sommaire', 'oui') == 'oui' else ''
    couverture = f'''<div class="couverture"><div class="module">Communication interservices - Mastère 1</div>
<h1>{meta.get("titre", "")}</h1><div class="sous-titre">{meta.get("sous_titre", "")}</div>
<div class="meta">{meta.get("meta", "")}</div></div>'''
    page = f'''<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>{meta.get("titre","")}</title></head><body>
<span class="entete">{meta.get("entete", meta.get("titre", ""))}</span><span class="public">{"Formateur - ne pas distribuer" if formateur else "Document apprenant"}</span>
{bandeau}{couverture}{sommaire}{corps}</body></html>'''
    from pygments.formatters import HtmlFormatter
    css_code = HtmlFormatter(style='friendly').get_style_defs('.codehilite')
    nom = os.path.splitext(os.path.basename(chemin))[0]
    os.makedirs(SORTIE, exist_ok=True)
    open(os.path.join(SORTIE, nom + '.html'), 'w', encoding='utf-8').write(page)
    doc = HTML(string=page, base_url=ICI).render(stylesheets=[CSS(os.path.join(ICI, 'style.css')), CSS(string=css_code + ' .codehilite .err{border:none}')])
    doc.write_pdf(os.path.join(SORTIE, nom + '.pdf'))
    return nom, len(doc.pages)

if __name__ == '__main__':
    fichiers = sys.argv[1:] or sorted(glob.glob(os.path.join(ICI, 'src', '*.md')))
    for f in fichiers:
        nom, n = construire(f)
        print(f'{nom}.pdf : {n} pages')
