#!/usr/bin/env python3
"""Génère le site statique seyder-finance.com (EN + ET) dans out/html, puis site.tgz."""
import json, os, shutil, tarfile, html, datetime, io

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
BASE = "https://seyder-finance.com"
DEAL = "https://seyder-deal.com/en"
TODAY = datetime.date.today().isoformat()
ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
ARROW2 = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
ICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%230A5CFF'/%3E%3Ccircle cx='32' cy='32' r='9' fill='%23fff'/%3E%3C/svg%3E"

# clé de page -> chemin par langue
PATHS = {
    "home": {"en": "/", "et": "/et/"},
    "tech": {"en": "/ai-automation-software/", "et": "/et/tarkvaraarendus-tehisintellekt/"},
    "adv": {"en": "/advisory/", "et": "/et/arinoustamine/"},
    "inv": {"en": "/investments/", "et": "/et/investeeringud/"},
    "deal": {"en": "/selling-or-acquiring-a-company/", "et": "/et/ettevotte-muuk-ja-ost/"},
}

UI = {
    "en": {"tech": "Technology", "adv": "Advisory", "inv": "Investments", "deal": "Selling or acquiring", "company": "Company",
           "contact": "Contact", "home": "Home", "more": "Learn more", "legal": "Legal notice &amp; privacy",
           "copy": "© 2026 Seyder Finance OÜ · Registry code 16949172", "addr": "Kanali tee 6, 10112 Tallinn, Estonia",
           "pub_t": "Publisher", "pub": "Seyder Finance OÜ, private limited company registered in the Estonian Business Register under code 16949172. Registered office: Kanali tee 6, 10112 Tallinn, Estonia. Contact: contact@seyder-finance.com.",
           "host_t": "Hosting", "host": "This website is hosted on a server operated by Hostinger International Ltd.",
           "priv_t": "Privacy", "priv": "This website uses no cookies, no analytics and no third-party trackers. If you write to us, your message is used only to answer you.",
           "cta_t": "Let’s discuss your project.", "cta_p": "Tell us in a few lines what you would like to build, improve or invest in."},
    "et": {"tech": "Tehnoloogia", "adv": "Nõustamine", "inv": "Investeeringud", "deal": "Ettevõtte müük ja ost", "company": "Ettevõte",
           "contact": "Kontakt", "home": "Avaleht", "more": "Loe lähemalt", "legal": "Õiguslik teave ja privaatsus",
           "copy": "© 2026 Seyder Finance OÜ · Registrikood 16949172", "addr": "Kanali tee 6, 10112 Tallinn, Eesti",
           "pub_t": "Väljaandja", "pub": "Seyder Finance OÜ, Eesti äriregistrisse registrikoodiga 16949172 kantud osaühing. Aadress: Kanali tee 6, 10112 Tallinn, Eesti. Kontakt: contact@seyder-finance.com.",
           "host_t": "Majutus", "host": "Seda veebisaiti majutatakse Hostinger International Ltd. hallataval serveril.",
           "priv_t": "Privaatsus", "priv": "See veebisait ei kasuta küpsiseid, analüütikat ega kolmandate osapoolte jälgijaid. Kui kirjutate meile, kasutatakse teie sõnumit üksnes vastamiseks.",
           "cta_t": "Arutame teie projekti.", "cta_p": "Kirjutage meile mõne reaga, mida soovite ehitada, parendada või millesse investeerida."},
}

ORG = {
    "@type": "Organization", "@id": BASE + "/#org", "name": "Seyder Finance", "legalName": "Seyder Finance OÜ",
    "url": BASE + "/", "email": "contact@seyder-finance.com",
    "identifier": {"@type": "PropertyValue", "propertyID": "Estonian Business Register code", "value": "16949172"},
    "address": {"@type": "PostalAddress", "streetAddress": "Kanali tee 6", "postalCode": "10112",
                "addressLocality": "Tallinn", "addressCountry": "EE"},
    "areaServed": ["EE", "EU"], "knowsLanguage": ["en", "et", "fr"],
}


def head(lang, key, title, desc, ld):
    p = PATHS[key]
    alt = "".join('<link rel="alternate" hreflang="%s" href="%s%s">\n' % (l, BASE, p[l]) for l in ("en", "et"))
    alt += '<link rel="alternate" hreflang="x-default" href="%s%s">\n' % (BASE, p["en"])
    return f"""<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{html.escape(desc, quote=True)}">
<meta name="theme-color" content="#FFFFFF">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Seyder Finance">
<meta property="og:locale" content="{'et_EE' if lang == 'et' else 'en_GB'}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{html.escape(desc, quote=True)}">
<meta property="og:url" content="{BASE}{p[lang]}">
<link rel="canonical" href="{BASE}{p[lang]}">
{alt}<link rel="icon" href="{ICON}">
<link rel="stylesheet" href="/assets/site.css?v={VER}">
<script type="application/ld+json">{json.dumps({"@context": "https://schema.org", "@graph": ld}, ensure_ascii=False)}</script>
</head>
"""


def langsw(lang, key):
    p = PATHS[key]
    return ('<div class="lang" role="group" aria-label="Language">'
            f'<a href="{p["en"]}" hreflang="en" lang="en"{" aria-current=\"true\"" if lang == "en" else ""}>EN</a>'
            f'<a href="{p["et"]}" hreflang="et" lang="et"{" aria-current=\"true\"" if lang == "et" else ""}>ET</a></div>')


def footer(lang):
    u = UI[lang]
    links = "".join(f'<a href="{PATHS[k][lang]}">{u[k]}</a>' for k in ("tech", "adv", "inv", "deal"))
    return f"""<footer><div class="wrap">
<nav class="fnav" aria-label="Footer"><a href="{PATHS['home'][lang]}">{u['home']}</a>{links}<a href="mailto:contact@seyder-finance.com">{u['contact']}</a></nav>
<div class="fbar"><span>{u['copy']}</span><span>{u['addr']}</span></div>
<details><summary>{u['legal']}</summary>
<div class="legal">
<div><b>{u['pub_t']}</b>{u['pub']}</div>
<div><b>{u['host_t']}</b>{u['host']}</div>
<div><b>{u['priv_t']}</b>{u['priv']}</div>
</div>
</details>
</div></footer>
"""


# ---------------------------------------------------------------- accueil
HOME = {
    "en": dict(
        title="Seyder Finance | AI, software &amp; advisory in Tallinn, Estonia",
        desc="Seyder Finance OÜ (Tallinn, Estonia) helps companies run better and grow: AI, automation and custom software, business advisory, and equity investments.",
        kick="Seyder Finance OÜ · Tallinn", h1=("Technology, advisory", "and investment for", "ambitious companies."),
        lead="We build the systems companies run on, advise the people who lead them and, when the conviction is there, invest alongside them.",
        b1="Get in touch", b2="What we do",
        o=[("01 · Technology", "AI &amp; automation", "AI integration, process automation and custom software."),
           ("02 · Advisory", "Strategy &amp; performance", "Growth, operations and transformation, with leadership."),
           ("03 · Investments", "Equity stakes", "Minority and majority stakes, with active involvement.")],
        ch=[("Technology", ("Automation, AI and software,", "built into the business."),
             "We find where technology creates measurable value, then design, build and run it inside existing teams, so the company works faster, with fewer manual tasks and better information.",
             [("Process automation", "Reporting, data flows, operations"), ("AI integration", "Assistants, document processing, analysis"), ("Custom software", "Web applications and integrations")],
             "AI, automation and software development"),
            ("Advisory", ("Clear thinking", "for decisive moments."),
             "We work with founders and executives on the questions that shape a company: where to grow, how to perform better, and how to prepare for the next stage.",
             [("Strategy &amp; growth", "Positioning, priorities, expansion"), ("Operational performance", "Organisation, processes, costs"), ("Transformation", "Digital and organisational change")],
             "Business advisory"),
            ("Investments", ("Long-term capital,", "active involvement."),
             "We take minority and majority stakes in companies where we can add value, and work alongside management to give them new momentum: commercially, operationally and digitally.",
             [("Equity stakes", "Minority and majority positions"), ("Turnaround &amp; revitalisation", "Hands-on operational support"), ("Value creation", "Technology as a lever for growth"),
              ("Selling or acquiring a company", f'Advisory for owners and buyers, and <a class="x" href="{DEAL}">Seyder Deal</a> for companies under €5M')],
             "Our investment approach")],
        ap=("Approach", ("One team, from diagnosis", "to lasting results."),
            [("Understand", "We study the business, its people, processes and numbers before recommending anything."),
             ("Design", "We define a precise plan with clear scope, priorities and expected outcomes."),
             ("Execute", "We implement alongside the teams who run the company, not from a distance."),
             ("Sustain", "We stay involved and keep improving as the company and its ambitions evolve.")]),
        co=("The company", [("Registry code", "16949172"), ("Register", "Estonian Business Register"), ("Registered office", "Kanali tee 6, 10112 Tallinn, Estonia"), ("Contact", None)]),
        ct=(("Let’s discuss", "your next chapter."), "Tell us in a few lines what you would like to build, improve or invest in."),
    ),
    "et": dict(
        title="Seyder Finance | Tarkvaraarendus, tehisintellekt ja ärinõustamine",
        desc="Seyder Finance OÜ (Tallinn) aitab ettevõtetel paremini toimida ja kasvada: tehisintellekt, automatiseerimine ja tarkvaraarendus, ärinõustamine ning osalused.",
        kick="Seyder Finance OÜ · Tallinn", h1=("Tehnoloogia, nõustamine", "ja investeeringud", "ambitsioonikatele ettevõtetele."),
        lead="Ehitame süsteeme, millele ettevõtted toetuvad, nõustame neid juhtivaid inimesi ja, kui veendumus on olemas, investeerime koos nendega.",
        b1="Võtke ühendust", b2="Mida me teeme",
        o=[("01 · Tehnoloogia", "Tehisintellekt ja automatiseerimine", "Tehisintellekti integreerimine, protsesside automatiseerimine ja eritarkvara."),
           ("02 · Nõustamine", "Strateegia ja tulemuslikkus", "Kasv, tegevus ja ümberkujundamine koos juhtkonnaga."),
           ("03 · Investeeringud", "Osalused", "Vähemus- ja enamusosalused aktiivse kaasalöömisega.")],
        ch=[("Tehnoloogia", ("Automatiseerimine, tehisintellekt ja tarkvara,", "osana igapäevasest äritegevusest."),
             "Leiame, kus tehnoloogia loob mõõdetavat väärtust, ning seejärel kavandame, ehitame ja haldame lahendusi koos olemasolevate meeskondadega, et ettevõte töötaks kiiremini, vähema käsitööga ja parema teabega.",
             [("Protsesside automatiseerimine", "Aruandlus, andmevood, tegevused"), ("Tehisintellekti integreerimine", "Assistendid, dokumenditöötlus, analüüs"), ("Eritarkvara", "Veebirakendused ja liidestused")],
             "Tarkvaraarendus, tehisintellekt ja automatiseerimine"),
            ("Nõustamine", ("Selge mõtlemine", "otsustavateks hetkedeks."),
             "Töötame asutajate ja juhtidega küsimustes, mis kujundavad ettevõtte tulevikku: kus kasvada, kuidas tulemuslikumalt toimida ja kuidas valmistuda järgmiseks etapiks.",
             [("Strateegia ja kasv", "Positsioneerimine, prioriteedid, laienemine"), ("Tegevuse tulemuslikkus", "Organisatsioon, protsessid, kulud"), ("Ümberkujundamine", "Digitaalsed ja organisatsioonilised muutused")],
             "Ärinõustamine"),
            ("Investeeringud", ("Pikaajaline kapital,", "aktiivne kaasalöömine."),
             "Omandame vähemus- ja enamusosalusi ettevõtetes, kuhu saame väärtust lisada, ning töötame koos juhtkonnaga, et anda neile uut hoogu: äriliselt, operatiivselt ja digitaalselt.",
             [("Osalused", "Vähemus- ja enamusosalused"), ("Ettevõtete tervendamine", "Praktiline operatiivne tugi"), ("Väärtuse loomine", "Tehnoloogia kui kasvu hoob"),
              ("Ettevõtte müük ja ost", f'Nõustamine omanikele ja ostjatele ning <a class="x" href="{DEAL}">Seyder Deal</a> alla 5 miljoni euro suuruste ettevõtete jaoks')],
             "Meie investeerimispõhimõtted")],
        ap=("Lähenemine", ("Üks meeskond analüüsist", "püsivate tulemusteni."),
            [("Mõistmine", "Uurime ettevõtet, selle inimesi, protsesse ja numbreid enne, kui midagi soovitame."),
             ("Kavandamine", "Koostame täpse plaani selge ulatuse, prioriteetide ja oodatavate tulemustega."),
             ("Elluviimine", "Viime lahendused ellu koos ettevõtet juhtivate meeskondadega, mitte eemalt."),
             ("Püsivus", "Jääme kaasatuks ja täiustame pidevalt, kui ettevõte ja selle ambitsioonid arenevad.")]),
        co=("Ettevõte", [("Registrikood", "16949172"), ("Register", "Eesti äriregister"), ("Aadress", "Kanali tee 6, 10112 Tallinn, Eesti"), ("Kontakt", None)]),
        ct=(("Arutame", "teie järgmist peatükki."), "Kirjutage meile mõne reaga, mida soovite ehitada, parendada või millesse investeerida."),
    ),
}


def rev(parts):
    n = len(parts)
    return "".join('<span class="rev"><span%s>%s</span></span>' % (' class="m"' if i == n - 1 and n > 1 else "", t) for i, t in enumerate(parts))


def home(lang):
    h, u = HOME[lang], UI[lang]
    ids = ["technology", "advisory", "investments"]
    keys = ["tech", "adv", "inv"]
    ld = [ORG, {"@type": "WebSite", "@id": BASE + "/#site", "url": BASE + "/", "name": "Seyder Finance",
                "inLanguage": ["en", "et"], "publisher": {"@id": BASE + "/#org"}}]
    s = head(lang, "home", h["title"], h["desc"], ld)
    s += f"""<body>
<div id="intro" aria-hidden="true"><div class="t">Seyder Finance</div></div>
<div id="cur" aria-hidden="true"></div>
<div id="stage" aria-hidden="true"><canvas id="gl"></canvas></div>

<header id="hd"><div class="wrap">
<a href="#top" class="brand">Seyder Finance</a>
<nav aria-label="Main">
<a href="#technology">{u['tech']}</a>
<a href="#advisory">{u['adv']}</a>
<a href="#investments">{u['inv']}</a>
<a href="#company">{u['company']}</a>
{langsw(lang, 'home')}
<a href="#contact" class="cta">{u['contact']}</a>
</nav>
</div></header>

<main id="top">
<section class="hero sec" data-shape="0">
<div class="wrap">
<div class="col">
<div class="kick mono fd"><b></b>{h['kick']}</div>
<h1>{rev(h['h1'])}</h1>
<p class="lead fd">{h['lead']}</p>
<div class="btns fd">
<a class="btn p" href="#contact">{h['b1']} {ARROW}</a>
<a class="btn g" href="#technology">{h['b2']}</a>
</div>
</div>
<div class="offer fd">
"""
    for i, (m, t, p) in enumerate(h["o"]):
        s += f'<a href="#{ids[i]}"><span class="mono">{m}</span><h3>{t} {ARROW2}</h3><p>{p}</p></a>\n'
    s += "</div>\n</div>\n</section>\n"
    for i, (name, h2, d, items, more) in enumerate(h["ch"]):
        lis = "".join(f"<li><i>{i+1}.{j+1}</i><div>{a}<small>{b}</small></div></li>\n" for j, (a, b) in enumerate(items))
        s += f"""
<section class="chap sec" id="{ids[i]}" data-shape="{i+1}">
<div class="wrap"><div class="col">
<div class="idx mono fd"><span>0{i+1}</span><span>{name}</span></div>
<h2>{rev(h2)}</h2>
<p class="d fd">{d}</p>
<ul class="list fd">
{lis}</ul>
<a class="more fd" href="{PATHS[keys[i]][lang]}">{more} {ARROW2}</a>
</div></div>
</section>
"""
    an, ah, steps = h["ap"]
    s += f"""
<section class="band" id="approach">
<div class="wrap">
<div class="idx mono fd"><span>04</span><span>{an}</span></div>
<h2 style="max-width:820px">{rev(ah)}</h2>
<div class="steps fd">
""" + "".join(f'<div class="step"><span class="mono">0{i+1}</span><h4>{a}</h4><p>{b}</p></div>\n' for i, (a, b) in enumerate(steps)) + "</div>\n</div>\n</section>\n"
    cn, facts = h["co"]
    mail = '<a href="mailto:contact@seyder-finance.com">contact@seyder-finance.com</a>'
    s += f"""
<section class="band" id="company" style="padding-top:0">
<div class="wrap">
<div class="idx mono fd"><span>05</span><span>{cn}</span></div>
<h2><span class="rev"><span>Seyder Finance OÜ</span></span></h2>
<div class="facts fd">
""" + "".join(f'<div class="fact"><span class="mono">{a}</span><div>{b or mail}</div></div>\n' for a, b in facts) + "</div>\n</div>\n</section>\n"
    ch2, cp = h["ct"]
    s += f"""
<section class="contact" id="contact">
<div class="wrap">
<h2>{rev(ch2)}</h2>
<p class="lead fd">{cp}</p>
<div class="btns fd"><a class="btn p" href="mailto:contact@seyder-finance.com">contact@seyder-finance.com {ARROW}</a></div>
</div>
</section>
</main>

{footer(lang)}
<script src="/assets/home.js?v={VER}"></script>
</body>
</html>
"""
    return s


# ---------------------------------------------------------------- pages de service
# blocs : ("h2", titre) | ("p", html) | ("ul", [html...]) | ("card", titre, html, [(libellé, url, primaire)])
PAGES = {
    "tech": {
        "en": dict(
            title="AI integration, automation &amp; custom software | Seyder Finance",
            desc="AI integration, process automation and custom software development from Tallinn, Estonia. We design, build and run systems inside your existing teams.",
            h1="AI, automation and custom software development",
            lead="We find where technology creates measurable value in a company, then design, build and run it with the teams already in place.",
            service="AI integration, process automation and custom software development",
            body=[
                ("h2", "Process automation"),
                ("p", "Most companies lose hours every week to tasks nobody chose: re-keying data between tools, building the same report by hand, chasing documents. We map these flows, measure what they cost and automate the ones that pay back quickly."),
                ("ul", ["Reporting and dashboards fed directly from your accounting, sales and operations tools", "Data flows between systems that were never designed to talk to each other", "Back-office operations: invoicing, order handling, document collection, reminders"]),
                ("h2", "AI integration"),
                ("p", "Artificial intelligence is useful when it is wired into real work, with clear limits and a human in control. We integrate language models into existing processes rather than adding one more tool to learn."),
                ("ul", ["Internal assistants that answer from your own documents and data", "Document processing: extraction, classification and checks on contracts, invoices and filings", "Analysis: market research, monitoring and decision support"]),
                ("h2", "Custom software development"),
                ("p", "When no product on the market fits, we build it: web applications, internal platforms and integrations, designed for the people who will use them every day and delivered in short iterations."),
                ("h2", "How we work"),
                ("p", "Every project starts with the business, not the technology. We study the processes and the numbers, agree on a precise scope and expected outcome, build alongside your team and stay involved once the system is live. We use what we build: the companies we hold stakes in run on the same tools."),
            ],
        ),
        "et": dict(
            title="Tarkvaraarendus, tehisintellekt ja automatiseerimine | Seyder Finance",
            desc="Tarkvaraarendus, tehisintellekti integreerimine ja äriprotsesside automatiseerimine Tallinnast. Kavandame, ehitame ja haldame lahendusi koos teie meeskonnaga.",
            h1="Tarkvaraarendus, tehisintellekt ja protsesside automatiseerimine",
            lead="Leiame, kus tehnoloogia loob ettevõttes mõõdetavat väärtust, ning kavandame, ehitame ja haldame lahendusi koos olemasolevate meeskondadega.",
            service="Tarkvaraarendus, tehisintellekti integreerimine ja protsesside automatiseerimine",
            body=[
                ("h2", "Äriprotsesside automatiseerimine"),
                ("p", "Enamik ettevõtteid kaotab igal nädalal tunde ülesannetele, mida keegi pole teadlikult valinud: andmete ümbertrükkimine ühest tööriistast teise, sama aruande käsitsi koostamine, dokumentide tagaajamine. Kaardistame need töövood, mõõdame nende kulu ja automatiseerime need, mis tasuvad end kiiresti ära."),
                ("ul", ["Aruandlus ja juhtimislauad, mis saavad andmed otse raamatupidamis-, müügi- ja tootmistarkvarast", "Andmevood süsteemide vahel, mis ei olnud loodud omavahel suhtlema", "Tugitegevused: arveldus, tellimuste käsitlemine, dokumentide kogumine, meeldetuletused"]),
                ("h2", "Tehisintellekt ettevõttes"),
                ("p", "Tehisintellektist on kasu siis, kui see on seotud päris tööga, sellel on selged piirid ja otsustab inimene. Integreerime keelemudelid olemasolevatesse protsessidesse, selle asemel et lisada veel üks tööriist, mida tuleb õppida."),
                ("ul", ["Sisemised assistendid, mis vastavad teie enda dokumentide ja andmete põhjal", "Dokumenditöötlus: lepingute, arvete ja aruannete andmete väljavõtmine, liigitamine ja kontroll", "Analüüs: turu-uuringud, seire ja otsuste tugi"]),
                ("h2", "Eritarkvara arendus"),
                ("p", "Kui turul sobivat toodet ei ole, ehitame selle ise: veebirakendused, sisemised platvormid ja liidestused, mis on loodud neid iga päev kasutavatele inimestele ja valmivad lühikeste etappidena."),
                ("h2", "Kuidas me töötame"),
                ("p", "Iga projekt algab ärist, mitte tehnoloogiast. Uurime protsesse ja numbreid, lepime kokku täpse ulatuse ja oodatava tulemuse, ehitame koos teie meeskonnaga ning jääme kaasatuks ka pärast lahenduse kasutuselevõttu. Kasutame oma lahendusi ise: ettevõtted, milles meil on osalus, töötavad samade tööriistadega."),
            ],
        ),
    },
    "adv": {
        "en": dict(
            title="Business advisory: strategy, performance, transformation | Seyder Finance",
            desc="Business advisory for founders and executives: strategy and growth, operational performance, digital and organisational transformation. Based in Tallinn, Estonia.",
            h1="Business advisory for founders and executives",
            lead="We work on the questions that shape a company: where to grow, how to perform better, and how to prepare for the next stage.",
            service="Business advisory: strategy, operational performance and transformation",
            body=[
                ("h2", "Strategy and growth"),
                ("p", "Positioning, priorities and expansion. We help leadership choose where to compete and what to stop doing, then turn that choice into a plan with owners, numbers and dates. This includes entering new markets and assessing acquisitions."),
                ("h2", "Operational performance"),
                ("p", "Organisation, processes and costs. We look at how work actually flows through the company, where margin is lost and which changes will show up in the accounts. Recommendations come with the work to implement them."),
                ("h2", "Digital and organisational transformation"),
                ("p", f'Changing tools without changing how people work rarely delivers. We combine advisory with our own <a href="{PATHS["tech"]["en"]}">AI, automation and software development</a> capability, so the plan and its execution stay in the same hands.'),
                ("h2", "Who we work with"),
                ("p", f'Owner-managed companies and their executives, in Estonia and across Europe. We also advise owners preparing a sale and buyers preparing an acquisition: see <a href="{PATHS["deal"]["en"]}">selling or acquiring a company</a>.'),
            ],
        ),
        "et": dict(
            title="Ärinõustamine: strateegia, tulemuslikkus, muutused | Seyder Finance",
            desc="Ärinõustamine ja juhtimiskonsultatsioon asutajatele ja juhtidele: strateegia ja kasv, tegevuse tulemuslikkus, digitaalsed ja organisatsioonilised muutused. Tallinn.",
            h1="Ärinõustamine asutajatele ja juhtidele",
            lead="Töötame küsimustega, mis kujundavad ettevõtte tulevikku: kus kasvada, kuidas tulemuslikumalt toimida ja kuidas valmistuda järgmiseks etapiks.",
            service="Ärinõustamine: strateegia, tegevuse tulemuslikkus ja ümberkujundamine",
            body=[
                ("h2", "Strateegia ja kasv"),
                ("p", "Positsioneerimine, prioriteedid ja laienemine. Aitame juhtkonnal valida, kus konkureerida ja millest loobuda, ning muudame selle valiku plaaniks, millel on vastutajad, numbrid ja tähtajad. See hõlmab ka uutele turgudele sisenemist ja omandamiste hindamist."),
                ("h2", "Tegevuse tulemuslikkus"),
                ("p", "Organisatsioon, protsessid ja kulud. Vaatame, kuidas töö ettevõttes tegelikult liigub, kus marginaal kaob ja millised muudatused kajastuvad majandustulemustes. Soovitustega kaasneb ka nende elluviimine."),
                ("h2", "Digitaalne ja organisatsiooniline ümberkujundamine"),
                ("p", f'Tööriistade vahetamine ilma tööviise muutmata annab harva tulemust. Ühendame juhtimiskonsultatsiooni omaenda <a href="{PATHS["tech"]["et"]}">tarkvaraarenduse, tehisintellekti ja automatiseerimise</a> võimekusega, nii et plaan ja selle elluviimine jäävad samadesse kätesse.'),
                ("h2", "Kellega me töötame"),
                ("p", f'Omanike juhitud ettevõtete ja nende juhtidega Eestis ja mujal Euroopas. Nõustame ka omanikke, kes valmistuvad ettevõtte müügiks, ja ostjaid, kes valmistuvad omandamiseks: vaata <a href="{PATHS["deal"]["et"]}">ettevõtte müük ja ost</a>.'),
            ],
        ),
    },
    "inv": {
        "en": dict(
            title="Equity investments in small and mid-sized companies | Seyder Finance",
            desc="Seyder Finance takes minority and majority stakes in small and mid-sized companies and works alongside management: commercial, operational and digital support.",
            h1="Long-term equity investments, with active involvement",
            lead="We take minority and majority stakes in companies where we can add value, and work alongside management to give them new momentum.",
            service="Equity investments in small and mid-sized companies",
            body=[
                ("h2", "What we look for"),
                ("ul", ["Established small and mid-sized companies with a real product, real customers and room to improve", "Situations where ownership is changing: succession, a founder stepping back, a business that needs new momentum", "Sectors we can understand in depth and where technology can change the economics"]),
                ("h2", "How we invest"),
                ("p", "Minority or majority, depending on what the company needs. We invest our own capital, with no fund deadline forcing an exit, which lets us think in years rather than quarters."),
                ("h2", "What we bring beyond capital"),
                ("p", f'Capital alone rarely changes a company. We bring hands-on support in sales, operations and finance, and our own <a href="{PATHS["tech"]["en"]}">AI, automation and software</a> team to modernise how the business runs.'),
                ("h2", "Present an opportunity"),
                ("p", f'If you own a company and are thinking about its next stage, write to us in confidence. If you are looking to sell or to buy a smaller business, see <a href="{PATHS["deal"]["en"]}">selling or acquiring a company</a>.'),
                ("p", "<small>Seyder Finance OÜ invests its own funds. It does not manage third-party money and does not offer investment services to the public.</small>"),
            ],
        ),
        "et": dict(
            title="Investeeringud ettevõtetesse: vähemus- ja enamusosalused | Seyder Finance",
            desc="Seyder Finance omandab vähemus- ja enamusosalusi väikestes ja keskmise suurusega ettevõtetes ning töötab koos juhtkonnaga: äriline, operatiivne ja digitaalne tugi.",
            h1="Pikaajalised investeeringud ettevõtetesse aktiivse kaasalöömisega",
            lead="Omandame vähemus- ja enamusosalusi ettevõtetes, kuhu saame väärtust lisada, ning töötame koos juhtkonnaga, et anda neile uut hoogu.",
            service="Investeeringud väikestesse ja keskmise suurusega ettevõtetesse",
            body=[
                ("h2", "Mida me otsime"),
                ("ul", ["Tegutsevaid väikeseid ja keskmise suurusega ettevõtteid, millel on päris toode, päris kliendid ja arenguruumi", "Olukordi, kus omanikering muutub: põlvkonnavahetus, asutaja taandumine või ettevõte, mis vajab uut hoogu", "Valdkondi, mida suudame süvitsi mõista ja kus tehnoloogia võib ärimudelit muuta"]),
                ("h2", "Kuidas me investeerime"),
                ("p", "Vähemus- või enamusosalus, sõltuvalt sellest, mida ettevõte vajab. Investeerime omaenda kapitali ja meil ei ole fondi tähtaega, mis sunniks väljuma, seega saame mõelda aastates, mitte kvartalites."),
                ("h2", "Mida toome lisaks kapitalile"),
                ("p", f'Kapital üksi muudab ettevõtet harva. Pakume praktilist tuge müügis, tegevuses ja finantsjuhtimises ning omaenda <a href="{PATHS["tech"]["et"]}">tarkvaraarenduse, tehisintellekti ja automatiseerimise</a> meeskonda, et ajakohastada ettevõtte toimimist.'),
                ("h2", "Tutvustage võimalust"),
                ("p", f'Kui olete ettevõtte omanik ja mõtlete selle järgmisele etapile, kirjutage meile konfidentsiaalselt. Kui soovite müüa või osta väiksemat ettevõtet, vaata <a href="{PATHS["deal"]["et"]}">ettevõtte müük ja ost</a>.'),
                ("p", "<small>Seyder Finance OÜ investeerib oma vahendeid. Ettevõte ei valitse kolmandate isikute raha ega paku avalikkusele investeerimisteenuseid.</small>"),
            ],
        ),
    },
    "deal": {
        "en": dict(
            title="Selling or acquiring a company: how to prepare | Seyder Finance",
            desc="How owners prepare a company for sale and how buyers prepare an acquisition. Advisory from Seyder Finance, and Seyder Deal for companies valued under €5M.",
            h1="Selling or acquiring a company",
            lead="A sale or an acquisition is decided long before the first meeting. Here is how we help owners and buyers prepare, and where to go for transactions under €5 million.",
            service="Advisory for company owners preparing a sale and buyers preparing an acquisition",
            body=[
                ("h2", "If you own a company and are thinking of selling"),
                ("p", "Buyers pay for what they can verify and for what will keep working after you leave. The work that raises a price is done twelve to twenty-four months before a sale:"),
                ("ul", ["Clean, readable accounts and reporting a buyer can trust at first reading", "Processes that are documented and automated, so the business does not depend on one person", "A clear picture of what the company is worth and why, before anyone else tells you"]),
                ("p", f'This is where our <a href="{PATHS["adv"]["en"]}">advisory</a> and <a href="{PATHS["tech"]["en"]}">technology</a> work meet: we prepare the company itself, not just the presentation.'),
                ("h2", "If you want to acquire a company"),
                ("p", "Most first-time buyers underestimate two things: how the acquisition will be financed, and what has to change in the first hundred days. We help buyers assess a target’s operations and systems, and plan what to modernise after closing."),
                ("h2", "When we invest ourselves"),
                ("p", f'In some situations we take a stake alongside the owner or the buyer. See our <a href="{PATHS["inv"]["en"]}">investment approach</a>.'),
                ("card", "Companies under €5 million: Seyder Deal",
                 f'For smaller transactions, our group operates <a href="{DEAL}">Seyder Deal, a marketplace to buy and sell companies under €5M</a> across the European Union and the United Kingdom. Listings are free, with no commission, and the site offers valuation and acquisition-financing calculators.',
                 [("Browse companies for sale", DEAL + "/businesses-for-sale", True), ("Estimate a company’s value", DEAL + "/business-valuation", False)]),
            ],
        ),
        "et": dict(
            title="Ettevõtte müük ja ost: kuidas valmistuda | Seyder Finance",
            desc="Kuidas omanik valmistab ettevõtte müügiks ette ja kuidas ostja valmistub ettevõtte ostuks. Seyder Finance’i nõustamine ning Seyder Deal alla 5 miljoni euro tehinguteks.",
            h1="Ettevõtte müük ja ost",
            lead="Ettevõtte müük või ost otsustatakse ammu enne esimest kohtumist. Siin on, kuidas aitame omanikel ja ostjatel valmistuda ning kuhu pöörduda alla 5 miljoni euro suuruste tehingute puhul.",
            service="Nõustamine ettevõtte müügiks valmistuvatele omanikele ja ettevõtte ostuks valmistuvatele ostjatele",
            body=[
                ("h2", "Kui olete omanik ja kaalute ettevõtte müüki"),
                ("p", "Ostja maksab selle eest, mida ta saab kontrollida ja mis toimib ka pärast teie lahkumist. Töö, mis hinda tõstab, tehakse ära 12 kuni 24 kuud enne müüki:"),
                ("ul", ["Korras ja arusaadav raamatupidamine ning aruandlus, mida ostja saab esimesel lugemisel usaldada", "Dokumenteeritud ja automatiseeritud protsessid, et ettevõte ei sõltuks ühest inimesest", "Selge pilt sellest, kui palju ettevõte väärt on ja miks, enne kui seda ütleb keegi teine"]),
                ("p", f'Siin kohtuvad meie <a href="{PATHS["adv"]["et"]}">ärinõustamine</a> ja <a href="{PATHS["tech"]["et"]}">tehnoloogiatöö</a>: valmistame ette ettevõtte enda, mitte ainult esitluse.'),
                ("h2", "Kui soovite ettevõtet osta"),
                ("p", "Enamik esmakordseid ostjaid alahindab kahte asja: kuidas ost rahastatakse ja mis peab muutuma esimese saja päeva jooksul. Aitame ostjatel hinnata sihtettevõtte tegevust ja süsteeme ning kavandada, mida pärast tehingut ajakohastada."),
                ("h2", "Kui investeerime ise"),
                ("p", f'Mõnes olukorras omandame osaluse koos omaniku või ostjaga. Vaata meie <a href="{PATHS["inv"]["et"]}">investeerimispõhimõtteid</a>.'),
                ("card", "Alla 5 miljoni euro suurused ettevõtted: Seyder Deal",
                 f'Väiksemate tehingute jaoks haldab meie grupp platvormi <a href="{DEAL}">Seyder Deal, kus saab osta ja müüa alla 5 miljoni euro väärtuses ettevõtteid</a> kogu Euroopa Liidus ja Ühendkuningriigis. Kuulutused on tasuta ja vahendustasuta ning saidil on ettevõtte väärtuse ja ostu rahastamise kalkulaatorid. Platvorm on praegu inglise, prantsuse, saksa, hispaania ja itaalia keeles.',
                 [("Vaata müügis olevaid ettevõtteid", DEAL + "/businesses-for-sale", True), ("Hinda ettevõtte väärtust", DEAL + "/business-valuation", False)]),
            ],
        ),
    },
}


def page(lang, key):
    d, u = PAGES[key][lang], UI[lang]
    url = BASE + PATHS[key][lang]
    ld = [ORG,
          {"@type": "Service", "@id": url + "#service", "name": d["h1"], "serviceType": d["service"], "description": d["desc"],
           "url": url, "inLanguage": lang, "provider": {"@id": BASE + "/#org"}, "areaServed": ["EE", "EU"]},
          {"@type": "BreadcrumbList", "itemListElement": [
              {"@type": "ListItem", "position": 1, "name": u["home"], "item": BASE + PATHS["home"][lang]},
              {"@type": "ListItem", "position": 2, "name": d["h1"], "item": url}]}]
    s = head(lang, key, d["title"], d["desc"], ld)
    nav = "".join(f'<a href="{PATHS[k][lang]}"{" aria-current=\"page\"" if k == key else ""}>{u[k]}</a>\n' for k in ("tech", "adv", "inv", "deal"))
    s += f"""<body class="pg">
<header id="hd"><div class="wrap">
<a href="{PATHS['home'][lang]}" class="brand">Seyder Finance</a>
<nav aria-label="Main">
{nav}{langsw(lang, key)}
<a href="mailto:contact@seyder-finance.com" class="cta">{u['contact']}</a>
</nav>
</div></header>

<main class="page">
<div class="wrap"><div class="col">
<div class="crumb mono"><a href="{PATHS['home'][lang]}">{u['home']}</a><span>/</span><span>{u[key]}</span></div>
<h1>{d['h1']}</h1>
<p class="lead">{d['lead']}</p>
<div class="prose">
"""
    for b in d["body"]:
        if b[0] == "h2":
            s += f"<h2>{b[1]}</h2>\n"
        elif b[0] == "p":
            s += f"<p>{b[1]}</p>\n"
        elif b[0] == "ul":
            s += "<ul>\n" + "".join(f"<li>{x}</li>\n" for x in b[1]) + "</ul>\n"
        elif b[0] == "card":
            btns = "".join(f'<a class="btn {"p" if pr else "g"}" href="{href}">{lab} {ARROW}</a>' for lab, href, pr in b[3])
            s += f'<div class="card"><h2>{b[1]}</h2>\n<p>{b[2]}</p>\n<div class="btns">{btns}</div></div>\n'
    s += f"""<div class="card"><h2>{u['cta_t']}</h2>
<p>{u['cta_p']}</p>
<div class="btns"><a class="btn p" href="mailto:contact@seyder-finance.com">contact@seyder-finance.com {ARROW}</a></div></div>
</div>
</div></div>
</main>

{footer(lang)}</body>
</html>
"""
    return s


NGINX = r"""server {
    listen 80 default_server;
    server_name _;
    root /usr/share/nginx/html;
    index index.html;
    charset utf-8;
    absolute_redirect off;
    server_tokens off;
    if ($host = www.seyder-finance.com) { return 301 https://seyder-finance.com$request_uri; }
    gzip on;
    gzip_types text/css application/javascript application/xml text/plain image/svg+xml application/json;
    add_header X-Content-Type-Options nosniff always;
    add_header Referrer-Policy strict-origin-when-cross-origin always;
    location /assets/ { add_header Cache-Control "public, max-age=31536000, immutable"; }
    location = /index.html { return 301 /; }
    location / { try_files $uri $uri/ =404; add_header Cache-Control "public, max-age=300"; }
    error_page 404 /404.html;
}
"""

LLMS = """# Seyder Finance

> Seyder Finance OÜ is a company registered in Tallinn, Estonia (registry code 16949172). It provides AI integration, process automation and custom software development, business advisory, and takes equity stakes in small and mid-sized companies.

## Services
- [AI, automation and custom software](https://seyder-finance.com/ai-automation-software/)
- [Business advisory](https://seyder-finance.com/advisory/)
- [Equity investments](https://seyder-finance.com/investments/)
- [Selling or acquiring a company](https://seyder-finance.com/selling-or-acquiring-a-company/)

## Eesti keeles
- [Tarkvaraarendus, tehisintellekt ja automatiseerimine](https://seyder-finance.com/et/tarkvaraarendus-tehisintellekt/)
- [Ärinõustamine](https://seyder-finance.com/et/arinoustamine/)
- [Investeeringud](https://seyder-finance.com/et/investeeringud/)
- [Ettevõtte müük ja ost](https://seyder-finance.com/et/ettevotte-muuk-ja-ost/)

## Related
- [Seyder Deal](https://seyder-deal.com/en): marketplace to buy and sell companies under €5M in the EU and UK

Contact: contact@seyder-finance.com
"""


def write(path, content):
    full = os.path.join(OUT, "html", path.strip("/"), "index.html") if path.endswith("/") else os.path.join(OUT, "html", path.lstrip("/"))
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8") as f:
        f.write(content)


def main():
    global VER
    src = os.path.join(HERE, "src")
    css = open(os.path.join(src, "site.css"), encoding="utf-8").read()
    js = open(os.path.join(src, "home.js"), encoding="utf-8").read()
    import hashlib
    VER = hashlib.sha1((css + js).encode()).hexdigest()[:8]
    shutil.rmtree(OUT, ignore_errors=True)
    for lang in ("en", "et"):
        write(PATHS["home"][lang], home(lang))
        for key in PAGES:
            write(PATHS[key][lang], page(lang, key))
    write("/assets/site.css", css)
    write("/assets/home.js", js)
    sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
    for key, p in PATHS.items():
        for lang in ("en", "et"):
            sm += f"<url><loc>{BASE}{p[lang]}</loc><lastmod>{TODAY}</lastmod>"
            sm += "".join(f'<xhtml:link rel="alternate" hreflang="{l}" href="{BASE}{p[l]}"/>' for l in ("en", "et"))
            sm += f'<xhtml:link rel="alternate" hreflang="x-default" href="{BASE}{p["en"]}"/></url>\n'
    write("/sitemap.xml", sm + "</urlset>\n")
    write("/robots.txt", f"User-agent: *\nAllow: /\n\nSitemap: {BASE}/sitemap.xml\n")
    write("/llms.txt", LLMS)
    write("/404.html", '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Page not found | Seyder Finance</title><link rel="stylesheet" href="/assets/site.css"></head><body class="pg"><main class="page"><div class="wrap"><div class="col"><h1>Page not found</h1><p class="lead"><a href="/" style="color:var(--acc)">Back to the home page</a> · <a href="/et/" style="color:var(--acc)">Avalehele</a></p></div></div></main></body></html>')
    with open(os.path.join(OUT, "nginx.conf"), "w") as f:
        f.write(NGINX)
    # archive déterministe (pas de mtime) pour que le conteneur ne recharge que si le contenu change
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w") as tar:
        for root, dirs, files in os.walk(OUT):
            dirs.sort()
            for fn in sorted(files):
                fp = os.path.join(root, fn)
                ti = tar.gettarinfo(fp, arcname=os.path.relpath(fp, OUT))
                ti.mtime = 0; ti.uid = ti.gid = 0; ti.uname = ti.gname = ""
                with open(fp, "rb") as fh:
                    tar.addfile(ti, fh)
    import gzip
    with open(os.path.join(HERE, "site.tgz"), "wb") as f:
        with gzip.GzipFile(fileobj=f, mode="wb", mtime=0) as gz:
            gz.write(buf.getvalue())
    print("ok", VER, sum(len(f) for _, _, f in os.walk(OUT)), "fichiers")


if __name__ == "__main__":
    main()
