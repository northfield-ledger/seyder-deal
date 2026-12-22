#!/usr/bin/env python3
"""Article quotidien du blog Seyder Deal, écrit à partir des données BODACC de la base du site.

Tourne sur le serveur (cron). Aucune dépendance hors bibliothèque standard.
- Les chiffres viennent uniquement de la base ; le modèle rédige l'analyse autour.
- Tout nombre cité par le modèle doit exister dans les données fournies, sinon l'article est rejeté.
- Sortie : <OUT>/fr/<slug>.md, lu par le site via BLOG_EXTRA_DIR (aucun redéploiement).

Usage : daily.py [--dry-run]   (--dry-run écrit dans <BASE>/drafts au lieu de <BASE>/posts)
"""
import datetime as dt
import json
import os
import re
import statistics
import subprocess
import sys
import unicodedata
import urllib.request

BASE = os.environ.get('SDEAL_BLOG_DIR', '/docker/sdeal-blog')
DB_CONTAINER = os.environ.get('SDEAL_DB_CONTAINER', 'sdeal-db-1')
SITE = 'https://seyder-deal.com'
DRY = '--dry-run' in sys.argv
OUT = os.path.join(BASE, 'drafts' if DRY else 'posts', 'fr')
STATE = os.path.join(BASE, 'state.json')

SECTORS = {
    'industry': 'industrie', 'construction': 'BTP', 'retail': 'commerce', 'hospitality': 'hôtels et restaurants',
    'services': 'services aux entreprises', 'tech': 'logiciels et IT', 'ecommerce': 'e-commerce', 'health': 'santé',
    'transport': 'transport et logistique', 'food': 'agroalimentaire', 'crafts': 'artisanat', 'other': 'autres activités',
}
KINDS = {'rj': 'redressement judiciaire', 'sv': 'sauvegarde', 'lj': 'liquidation judiciaire'}
MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']


def log(msg):
    print(f"{dt.datetime.now().isoformat(timespec='seconds')} {msg}", flush=True)


def load_env():
    path = os.path.join(BASE, '.env')
    for line in open(path, encoding='utf-8'):
        if '=' in line and not line.startswith('#'):
            k, v = line.strip().split('=', 1)
            os.environ.setdefault(k, v)


def q(sql):
    """Exécute une requête en lecture et renvoie une liste de dictionnaires."""
    wrapped = f"select coalesce(json_agg(t), '[]'::json) from ({sql}) t"
    out = subprocess.run(['docker', 'exec', DB_CONTAINER, 'psql', '-U', 'sd', '-d', 'sd', '-At', '-c', wrapped],
                         capture_output=True, text=True, timeout=120)
    if out.returncode != 0:
        raise RuntimeError(out.stderr.strip()[:400])
    return json.loads(out.stdout.strip() or '[]')


def slugify(s):
    s = unicodedata.normalize('NFD', s)
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn').lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def eur(n):
    return f"{int(n):,}".replace(',', ' ') + ' €'


def num(n):
    return f"{int(n):,}".replace(',', ' ')


def fr_date(d):
    return f"{d.day}{'er' if d.day == 1 else ''} {MONTHS[d.month - 1]} {d.year}"


def clean(s, n=110):
    s = re.sub(r'\s+', ' ', (s or '').replace('<', ' ').replace('>', ' ')).strip(' .;,')
    return (s[:n].rsplit(' ', 1)[0] + '…') if len(s) > n else s


def gather():
    state = json.load(open(STATE)) if os.path.exists(STATE) else {'used': []}
    last = q("select greatest((select max(pub_date) from bodacc_sales), (select max(pub_date) from bodacc_proc where country = 'FR')) as d")[0]['d']
    end = dt.date.fromisoformat(last)
    start = end - dt.timedelta(days=6)
    win = f"pub_date between '{start}' and '{end}'"
    recent = {u['dept'] for u in state['used'] if u['date'] >= str(dt.date.today() - dt.timedelta(days=45))}
    ranking = q(f"""
        select dept, max(dept_name) as dept_name, sum(s) as sales, sum(p) as procs from (
          select dept, dept_name, 1 as s, 0 as p from bodacc_sales where {win} and dept is not null and price_eur > 0
          union all
          select dept, dept_name, 0, 1 from bodacc_proc where {win} and dept is not null and country = 'FR'
        ) x group by dept having sum(s) >= 3 order by sum(s) + sum(p) desc""")
    pick = next((r for r in ranking if r['dept'] not in recent), ranking[0] if ranking else None)
    if not pick:
        raise RuntimeError('aucun département avec assez de données sur la période')
    dept = pick['dept'].replace("'", '')
    sales = q(f"select city, activity, sector, price_eur from bodacc_sales where {win} and dept = '{dept}' and price_eur > 0 order by price_eur desc")
    procs = q(f"select city, kind, sector, staff from bodacc_proc where {win} and dept = '{dept}' and country = 'FR'")
    year = q(f"""select count(*) as n, percentile_cont(0.5) within group (order by price_eur) as median
                 from bodacc_sales where dept = '{dept}' and price_eur > 0 and pub_date > '{end - dt.timedelta(days=365)}'""")[0]
    nat = q(f"select count(*) as n, percentile_cont(0.5) within group (order by price_eur) as median from bodacc_sales where {win} and price_eur > 0")[0]
    nat_procs = q(f"select count(*) as n from bodacc_proc where {win} and country = 'FR'")[0]['n']
    return state, start, end, pick, sales, procs, year, nat, nat_procs


def build_facts(start, end, pick, sales, procs, year, nat, nat_procs):
    prices = [int(s['price_eur']) for s in sales]
    by_sector = {}
    for s in sales:
        by_sector.setdefault(s['sector'], []).append(int(s['price_eur']))
    by_kind = {}
    for p in procs:
        by_kind[p['kind']] = by_kind.get(p['kind'], 0) + 1
    proc_sector = {}
    for p in procs:
        proc_sector[p['sector']] = proc_sector.get(p['sector'], 0) + 1
    return {
        'departement': pick['dept_name'], 'code_departement': pick['dept'],
        'periode': f"du {fr_date(start)} au {fr_date(end)}",
        'cessions': {
            'nombre': len(prices), 'prix_median_eur': int(statistics.median(prices)),
            'prix_min_eur': min(prices), 'prix_max_eur': max(prices),
            'par_secteur': [{'secteur': SECTORS.get(k, k), 'nombre': len(v), 'prix_median_eur': int(statistics.median(v))}
                            for k, v in sorted(by_sector.items(), key=lambda kv: -len(kv[1]))],
            'exemples': [{'activite': clean(s['activity']), 'ville': clean(s['city'], 40), 'prix_eur': int(s['price_eur'])} for s in sales[:8]],
        },
        'procedures_collectives': {
            'nombre': len(procs),
            'par_type': [{'type': KINDS.get(k, k), 'nombre': n} for k, n in sorted(by_kind.items(), key=lambda kv: -kv[1])],
            'par_secteur': [{'secteur': SECTORS.get(k, k), 'nombre': n} for k, n in sorted(proc_sector.items(), key=lambda kv: -kv[1])],
        },
        'departement_12_mois': {'cessions': int(year['n']), 'prix_median_eur': int(year['median'] or 0)},
        'france_meme_periode': {'cessions': int(nat['n']), 'prix_median_eur': int(nat['median'] or 0), 'procedures': int(nat_procs)},
    }


def numbers_in(obj):
    found = set()
    for n in re.findall(r'\d+', json.dumps(obj, ensure_ascii=False)):
        found.add(n)
    return found


def unknown_numbers(text, facts):
    """Nombres de 3 chiffres ou plus cités dans le texte et absents des données (espaces de milliers retirés)."""
    known = numbers_in(facts)
    flat = re.sub(r'(?<=\d)[\s\u202f\u00a0.](?=\d{3}\b)', '', text)
    cited = set(re.findall(r'\d{3,}', flat))
    return sorted(n for n in cited if n not in known)


SYSTEM = """Tu es journaliste économique spécialisé en transmission d'entreprise. Tu écris pour des repreneurs et des cédants de TPE et PME.
Règles strictes :
- Tu n'utilises QUE les chiffres du JSON fourni. Aucun autre chiffre, aucune statistique externe, aucun taux, aucune année inventée.
- Tu ne cites aucun nom de société ni de personne.
- Tu ne donnes pas de conseil juridique ou fiscal chiffré. Tu restes factuel et utile.
- Français clair, phrases courtes, ton professionnel, pas de superlatifs, pas de formules creuses, jamais de tiret long.
- Markdown simple : paragraphes et titres de niveau 2 (##). Pas de HTML, pas de tableau, pas de titre de niveau 1, pas de liens.
Réponds en JSON : {"body": "..."}"""

USER = """Données officielles BODACC (annonces légales) pour le département {dep}, {periode} :

{facts}

Écris un article de 450 à 600 mots avec cette structure :
1. Un paragraphe d'ouverture qui donne le fait principal de la semaine dans le département.
2. "## Ce qui s'est vendu" : lecture des cessions (volumes, niveaux de prix, secteurs, deux ou trois exemples anonymes tirés de "exemples").
3. "## Les entreprises en difficulté" : lecture des procédures collectives et de ce qu'elles représentent pour un repreneur (reprise à la barre).
4. "## Ce qu'un repreneur peut en retenir" : trois enseignements concrets, déduits uniquement de ces données, en comparant avec les 12 derniers mois du département et avec la France sur la même période.
Si un volume est faible, dis-le et reste prudent dans l'interprétation."""


def deepseek(facts):
    body = json.dumps({
        'model': os.environ.get('DEEPSEEK_MODEL', 'deepseek-chat'),
        'temperature': 0.4,
        'response_format': {'type': 'json_object'},
        'messages': [
            {'role': 'system', 'content': SYSTEM},
            {'role': 'user', 'content': USER.format(dep=facts['departement'], periode=facts['periode'], facts=json.dumps(facts, ensure_ascii=False, indent=1))},
        ],
    }).encode()
    req = urllib.request.Request('https://api.deepseek.com/chat/completions', data=body, headers={
        'content-type': 'application/json', 'authorization': 'Bearer ' + os.environ['DEEPSEEK_API_KEY']})
    with urllib.request.urlopen(req, timeout=180) as r:
        data = json.load(r)
    text = json.loads(data['choices'][0]['message']['content'])['body']
    text = text.replace('—', ',').replace('–', '-').replace('<', '').replace('>', '')
    text = re.sub(r'^#\s.*\n', '', text.strip())
    return text.strip()


def figures_block(f, dept_slug):
    c, p, y, n = f['cessions'], f['procedures_collectives'], f['departement_12_mois'], f['france_meme_periode']
    lines = ['## Les chiffres', '', f"Période : {f['periode']}. Département : {f['departement']} ({f['code_departement']}).", '']
    lines.append(f"- Cessions publiées avec prix : {c['nombre']}")
    lines.append(f"- Prix médian : {eur(c['prix_median_eur'])} (de {eur(c['prix_min_eur'])} à {eur(c['prix_max_eur'])})")
    for s in c['par_secteur'][:5]:
        lines.append(f"- {s['secteur'].capitalize()} : {s['nombre']} cession{'s' if s['nombre'] > 1 else ''}, prix médian {eur(s['prix_median_eur'])}")
    lines.append(f"- Procédures collectives ouvertes : {p['nombre']}" + (' (' + ', '.join(f"{k['nombre']} en {k['type']}" for k in p['par_type']) + ')' if p['par_type'] else ''))
    lines.append(f"- Sur 12 mois dans le département : {num(y['cessions'])} cessions, prix médian {eur(y['prix_median_eur'])}")
    lines.append(f"- France, même période : {num(n['cessions'])} cessions, prix médian {eur(n['prix_median_eur'])}, {num(n['procedures'])} procédures collectives")
    lines += ['', '## Pour aller plus loin', '',
              f"- [Entreprises en difficulté à reprendre, {f['departement']} ({f['code_departement']})]({SITE}/fr/reprises-a-la-barre/{dept_slug})",
              f"- [Prix de cession constatés, par département et par secteur]({SITE}/fr/prix-de-cession)",
              f"- [Estimer la valeur d'une entreprise]({SITE}/fr/valorisation-entreprise)",
              '', f"Source : annonces légales du BODACC, traitement Seyder Deal. Les montants sont ceux publiés dans les annonces de cession."]
    return '\n'.join(lines)


def main():
    load_env()
    state, start, end, pick, sales, procs, year, nat, nat_procs = gather()
    facts = build_facts(start, end, pick, sales, procs, year, nat, nat_procs)
    log(f"département retenu : {facts['departement']} ({len(sales)} cessions, {len(procs)} procédures)")
    text, bad = '', []
    for attempt in range(3):
        text = deepseek(facts)
        bad = unknown_numbers(text, facts)
        if not bad and len(text) > 1800 and text.count('## ') >= 3:
            break
        log(f"tentative {attempt + 1} rejetée : nombres hors données {bad}, longueur {len(text)}")
    else:
        raise RuntimeError('article rejeté après 3 tentatives, rien publié')
    today = dt.date.today()
    dept_slug = f"{facts['code_departement'].lower()}-{slugify(facts['departement'])}"
    slug = f"reprise-entreprise-{slugify(facts['departement'])}-{today.isoformat()}"
    c = facts['cessions']
    title = f"Reprise d'entreprise, {facts['departement']} ({facts['code_departement']}) : {c['nombre']} cessions, prix médian {eur(c['prix_median_eur'])}"
    desc = (f"Cessions de fonds de commerce et procédures collectives, {facts['departement']} ({facts['code_departement']}), {facts['periode']} : "
            f"volumes, prix, secteurs et enseignements pour les repreneurs.")
    md = f"---\nkey: {slug}\ntitle: {title}\ndescription: {desc}\ndate: {today.isoformat()}\n---\n\n{text}\n\n{figures_block(facts, dept_slug)}\n"
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, slug + '.md')
    with open(path, 'w', encoding='utf-8') as fh:
        fh.write(md)
    os.chmod(path, 0o644)
    if not DRY:
        state['used'].append({'dept': facts['code_departement'], 'date': today.isoformat(), 'slug': slug})
        state['used'] = state['used'][-400:]
        json.dump(state, open(STATE, 'w'))
    log(f"écrit : {path}")


if __name__ == '__main__':
    try:
        main()
    except Exception as e:  # noqa: BLE001
        log(f"ERREUR {type(e).__name__}: {e}")
        sys.exit(1)
