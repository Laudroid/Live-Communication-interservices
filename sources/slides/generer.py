#!/usr/bin/env python3
"""Génère les supports projetables HTML autonomes à partir de slides/src/jourN.md.
Diapositives séparées par une ligne '---'. Première ligne : '# Titre' ; options en commentaire HTML :
<!-- titre --> diapositive de titre ; <!-- section --> diapositive de section ; <!-- deux --> deux colonnes (séparateur '|||')."""
import re, sys, os, glob, html
import markdown
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'docs'))
import diagrammes

ICI = os.path.dirname(os.path.abspath(__file__))

def schemas(t):
    def r(m):
        svg = diagrammes.seq(m.group(3)) if m.group(1) == 'seq' else diagrammes.flux(m.group(3))
        # agrandissement pour la projection (le viewBox conserve les proportions)
        svg = re.sub(r'width="(\d+)" height="(\d+)"', lambda g: f'width="{int(int(g.group(1))*1.7)}" height="{int(int(g.group(2))*1.7)}"', svg, count=1)
        leg = f'<div class="leg">{html.escape(m.group(2).strip())}</div>' if m.group(2) else ''
        return f'\n<div class="schema">{svg}{leg}</div>\n'
    return re.sub(r'```(seq|flux)(?:[ \t]+([^\n]*))?\n(.*?)```', r, t, flags=re.S)

def md(t):
    h = markdown.markdown(schemas(t), extensions=['extra', 'sane_lists'])
    return h.replace('<a href="http', '<a target="_blank" rel="noopener noreferrer" href="http')

def diapo(bloc, jour):
    lignes = bloc.strip().split('\n')
    titre = lignes[0].lstrip('# ').strip()
    corps = '\n'.join(lignes[1:])
    classes = ['slide']
    for opt in ('titre', 'section', 'deux'):
        if f'<!-- {opt} -->' in corps:
            classes.append(opt); corps = corps.replace(f'<!-- {opt} -->', '')
    if 'deux' in classes:
        g, d = corps.split('|||')
        contenu = f'<div class="cols"><div>{md(g)}</div><div>{md(d)}</div></div>'
    else:
        contenu = md(corps)
    if 'titre' in classes:
        return f'<section class="{" ".join(classes)}"><div class="kicker">Communication interservices - Mastère 1</div><h1>{html.escape(titre)}</h1><div class="sous">{contenu}</div></section>'
    if 'section' in classes:
        return f'<section class="{" ".join(classes)}"><div class="kicker">{jour}</div><h1>{html.escape(titre)}</h1><div class="sous">{contenu}</div></section>'
    return f'<section class="{" ".join(classes)}"><header><span>{jour}</span></header><h2>{html.escape(titre)}</h2><div class="corps">{contenu}</div></section>'

GABARIT = open(os.path.join(ICI, 'gabarit.html'), encoding='utf-8').read()

def generer(chemin):
    texte = open(chemin, encoding='utf-8').read()
    m = re.match(r'^<!-- jour: (.*?) -->\n', texte)
    jour = m.group(1); texte = texte[m.end():]
    blocs = [b for b in re.split(r'^---\s*$', texte, flags=re.M) if b.strip()]
    sections = '\n'.join(diapo(b, jour) for b in blocs)
    page = GABARIT.replace('{{TITRE}}', html.escape(jour)).replace('{{DIAPOS}}', sections)
    nom = os.path.splitext(os.path.basename(chemin))[0]
    sortie = os.path.join(ICI, f'support-{nom}.html')
    open(sortie, 'w', encoding='utf-8').write(page)
    return sortie, len(blocs)

if __name__ == '__main__':
    for f in sys.argv[1:] or sorted(glob.glob(os.path.join(ICI, 'src', '*.md'))):
        s, n = generer(f); print(os.path.basename(s), n, 'diapositives')
