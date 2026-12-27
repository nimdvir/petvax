"""Check generated HTML without a browser or making form submissions."""
from html.parser import HTMLParser
from pathlib import Path
from xml.etree import ElementTree
from urllib.parse import urlsplit, parse_qs
import base64,json,os,subprocess,sys
from business import business
from content import faq, partner_messages
from comparison import render
from indexnow import KEY
from html import escape
from datetime import date
os.chdir(Path(__file__).resolve().parent.parent)
out=Path('_site')
class Check(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links=[]
        self.outbound=[]
        self.ids=set()
        self.count=0
        self.description=""
        self.canonical=''
        self.schema=False
        self.graph=None
        self.title=False
        self.name=''
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if 'id' in a:
            assert a['id'] not in self.ids,a['id']
            self.ids.add(a['id'])
        if tag=='meta' and a.get('name')=='description': self.description=a['content']
        if tag=='h1': self.count+=1
        if tag=='title': self.title=True
        if tag=='link' and a.get('rel')=='canonical': self.canonical=a['href']
        if tag=='script' and a.get('type')=='application/ld+json':self.schema=True
        if tag=='a' and a.get('href','').startswith('https://'): self.outbound.append(a['href'])
        for key in ('href','src'):
            if key in a and not urlsplit(a[key]).scheme:self.links.append(a[key])
    def handle_endtag(self,tag):
        if tag=='script':self.schema=False
        if tag=='title':self.title=False
    def handle_data(self,data):
        if self.schema:self.graph=json.loads(data)['@graph']
        if self.title:self.name+=data
for mode in ('legacy','office','preview'):
    subprocess.run([sys.executable,'website/build.py'],env={**os.environ,'PETVAX_BOOKING':mode},check=True)
    sitemap = ElementTree.parse(out/'sitemap.xml')
    urls = [e.text for e in sitemap.iterfind('.//{*}loc')]
    routes = {urlsplit(u).path for u in urls}
    assert len(routes) == len(urls) and set(urls) == {business.base+p for p in routes}
    assert all(date.fromisoformat(e.text) <= date.today() for e in sitemap.iterfind('.//{*}lastmod'))
    assert {'/', '/book.html', '/partners/', '/guides/adult-boosters/'} <= routes
    files={f.relative_to(out).as_posix() for f in out.rglob('*') if f.is_file()}
    assert all(f.split('.')[-1] in {'html','xml','txt','js','jpg','jpeg','css','svg','json'} or f in {'CNAME','.petvax-build'} for f in files)
    assert not any(f.startswith(('office/','.agents/','media/','index-')) for f in files)
    art=json.loads(Path('website/art/animations.json').read_text())
    assert len(set(art['pets']))==len(art['pets'])==30
    assert all(u.startswith('https://res.cloudinary.com/dkndq6lyz/image/upload/') and u.endswith('.svg')
               for u in [art['main'],*art['pets']])
    home=(out/'index.html').read_text()
    assert home.count('class="mascot"')==5 and art['main'] in home
    ns='{http://www.w3.org/2000/svg}'
    portrait=ElementTree.parse(out/'assets/visit.svg').getroot()
    assert portrait.attrib['viewBox']=='0 0 560 315'
    assert [el.tag for el in portrait.iter()]==[ns+'svg',ns+'image']
    assert portrait[0].attrib['href'].startswith('data:image/jpeg;base64,')
    assert set(portrait[0].attrib)=={'width','height','href'}
    assert sum(f.startswith('pet-art/') for f in files)==60
    for i,url in enumerate(art['pets'],1):
        kind=('dog','cat','duo')[(i-1)//10]
        assert f'/petvax/{i:02}-{kind}-' in url
        paths=[out/'pet-art'/f'{i:02}{suffix}.svg' for suffix in ('','-still')]
        assert paths[0].stat().st_size < 102400 and paths[1].stat().st_size < 20000
        motion,still=[ElementTree.parse(file).getroot() for file in paths]
        assert motion.attrib==still.attrib=={'viewBox':'0 0 320 240'}
        assert [el.tag for el in motion.iter()]==[ns+'svg',ns+'style']+[ns+'image']*6
        assert [el.tag for el in still.iter()]==[ns+'svg',ns+'image']
        assert motion[0].text.count('3.3s step-end infinite')==5 and 'prefers-reduced-motion' in motion[0].text
        assert 'url(' not in motion[0].text and '@import' not in motion[0].text
        assert still[0].attrib==motion[1].attrib
        for frame in motion[1:]:
            assert set(frame.attrib)<={'width','height','href','class'}
            mime,data=frame.attrib['href'].split(',',1)
            assert mime=='data:image/webp;base64' and base64.b64decode(data,validate=True)[8:12]==b'WEBP'
    info=json.loads((out/'api/public/business-info.json').read_text())
    assert info['offer']['price']==75 and info['requiresConfirmation'] and 'Hell’s Kitchen' in info['serviceArea']
    assert set(info)=={'version','name','url','phone','verifiedOn','serviceArea','services','offer','requestUrl','requiresConfirmation','emergencyCare','documentation','profiles','professionalDisplayName','preferredContact','eligibility','microchipping'}
    assert info['professionalDisplayName']==business.person
    assert info['name']=='PetVax NYC' and info['phone']=='+13476440551'
    assert info['documentation']==business.documentation and info['offer']['includes']==business.includes
    summary=(out/'llms.txt').read_text()
    assert summary.startswith('# PetVax NYC\n') and len(summary.encode()) < 10_000
    for fact in (business.pricing,business.documentation,business.book,business.international_phone,business.identity,business.area,business.verified,business.person,business.instagram):
        assert fact in summary, fact
    assert not any(name in summary for name in ('/referrals/', 'confirmation-', 'GPTBot'))
    assert not business.referral_enabled and '/referrals/' not in routes
    confirmations={f for f in files if f.startswith('confirmation')}
    assert len(confirmations)==4
    assert all('content="noindex"' in (out/f).read_text() and 'gtm.js' not in (out/f).read_text() for f in confirmations)
    missing=(out/'404.html').read_text()
    assert 'content="noindex,nofollow"' in missing and 'gtm.js' not in missing
    assert not any('Anderson' in (out/f).read_text() for f in files if f.endswith(('.html','.json','.txt','.xml')))
    assert {p for p in files if p.endswith('.html')} == {'404.html'} | confirmations | {r[1:]+('index.html' if r.endswith('/') else '') for r in routes}
    if mode=='preview':
        assert (out/'robots.txt').read_text()=='User-agent: *\nDisallow: /\n' and KEY+'.txt' not in files
    else:
        assert (out/(KEY+'.txt')).read_text()==KEY
    if mode!='preview':
        from urllib.robotparser import RobotFileParser
        bots=RobotFileParser()
        policy=(out/'robots.txt').read_text()
        assert policy == f"User-agent: *\nDisallow: /office/\nAllow: /\n\nSitemap: {info['url']}sitemap.xml\n"
        bots.parse(policy.splitlines())
        for bot in ['Googlebot','Bingbot','Applebot','Claude-User','OAI-SearchBot','Claude-SearchBot','PerplexityBot','GPTBot','ClaudeBot','Google-Extended','ChatGPT-User','Applebot-Extended','Perplexity-User']:
            assert all(bots.can_fetch(bot,u) for u in urls + [info['url']+f for f in ('site.js','site.css','assets/visit.svg','api/public/business-info.json','llms.txt')]),bot
            assert not bots.can_fetch(bot,info['url']+'office/'),bot
    docs={}
    for route in routes:
        filename=route[1:]+('index.html' if route.endswith('/') else '')
        s=(out/filename).read_text()
        assert 'class="pet-divider"' in s and 'class="mascot"' in s
        assert 'type="module" src="/site.js?v=20261224b"' in s and not any(url in s for url in art['pets'])
        assert s.count('id="motion"')==s.count('id="loading"')==1
        assert 'Michael' not in s.replace('Michael Christian Andersen, LVT, VTS', ''), route
        assert 'Michael Christian Andersen, LVT, VTS' in s, route
        assert 'class="site-header" id="navbar"' in s and 'class="header-phone" href="sms:+13476440551"' in s, route
        assert 'class="header-menu" id="mobile-menu"' in s and '<a href="/about/">About</a>' in s, route
        doc=Check()
        doc.feed(s)
        assert doc.count==1 and doc.canonical=='https://www.petvax.org'+route and doc.graph[2]['url']==doc.canonical
        assert ('noindex' in s)==(mode=='preview') and s.count('gtm.js?id=')==int(mode!='preview' and route!='/book.html')
        assert not any(x in s for x in ['Hell’s Kitchen only','Albany','tailwindcss.com','@action','@provider'])
        org=doc.graph[0]
        assert org['@id']==business.base+'/#practice' and org['@type']=='Organization'
        assert org['disambiguatingDescription']==business.identity
        assert org['name']==info['name'] and org['sameAs']==info['profiles'] and org['telephone']==info['phone']
        offers=org['hasOfferCatalog']['itemListElement']
        assert [o['price'] for o in offers]==[75,75] and all(o['priceCurrency']=='USD' for o in offers)
        assert doc.description and doc.graph[2]['description']==doc.description
        assert not any(v in s for v in ('Dr. ', 'DVM', 'aggregateRating', 'streetAddress', 'openingHours', 'Good Neighbors, Happy Pets', '$10 credit', 'name="referral_code"', 'petvax.ai','health exam','@quote','@code','@area','@records')),route
        assert doc.graph[3]['name']==business.person and 'Anderson' not in s
        assert 'noai' not in s.lower() and 'nosnippet' not in s.lower()
        if route=='/partners/':
            targets=[urlsplit(href) for href in doc.outbound if 'utm_source=partnership' in href]
            assert len(targets)==len(partner_messages)
            for target,(audience,(_,path,_)) in zip(targets, partner_messages.items()):
                assert target.scheme=='https' and target.netloc=='www.petvax.org'
                assert target.path==path and path in routes
                assert parse_qs(target.query)=={'utm_source':['partnership'],'utm_medium':['community'],
                                                'utm_campaign':['local'],'utm_content':[audience]}
        if route in ('/', '/pricing/'):
            chart=render(75)
            assert ('id="comparison"' in s)==bool(chart) and chart in s
        docs[route]=doc
    assert len(routes)==len(set(d.name for d in docs.values()))>=20
    assert len(routes)==len(set(d.description for d in docs.values()))
    reachable={'/'}
    for _ in range(len(routes)):
        reachable.update({urlsplit(a).path for r in list(reachable) for a in docs[r].links if urlsplit(a).path in routes})
        if reachable==routes:break
    assert reachable==routes,routes-reachable
    for route,d in docs.items():
        for link in d.links:
            u=urlsplit(link)
            assert (u.path or route) in routes or u.path[1:] in files,(route,link)
            if u.fragment:assert u.fragment in docs[u.path or route].ids
    b=(out/'book.html').read_text()
    assert ('formsubmit.co/' in b)==(mode=='legacy')
    assert ('office.petvax.org/api/public/leads' in b)==(mode=='office')
    assert ('type="submit" disabled' in b)==(mode!='legacy')
    assert 'Hell’s Kitchen and surrounding neighborhoods' in b and 'Chelsea' not in b
    assert 'Text Us to Book' in home and 'sms:+13476440551' in home
    assert 'Each additional vaccine is $75.' in home and 'within 24 hours of vaccination' in home
    assert 'class="hero-number"><span class="contact-label">Text Us to Book</span>(347) 644-0551' in home and 'href="sms:+13476440551"' in home
    assert 'id="schedules"' in home and 'Puppy vaccine schedule' in home and 'Cat vaccines' in home
    assert 'michael2.jpg' in files or 'assets/michael2.jpg' in files
    css=(out/'site.css').read_text()
    assert '.site-header{position:sticky;top:0' in css and 'overflow-wrap:anywhere' not in css
    assert 'House call and pre-vaccination assessment' in home and 'Check the service area' not in home
    assert info['offer']['additionalVaccinePrice']==75 and 'surrounding neighborhoods' in info['serviceArea']
    entities=docs['/faq/'].graph[2]['mainEntity']
    assert [(e['name'],e['acceptedAnswer']['text']) for e in entities]==faq
    faq_html=(out/'faq/index.html').read_text()
    assert all(f'<summary>{escape(q)}</summary><p>{escape(a)}</p>' in faq_html for q,a in faq)
    assert 'googletagmanager.com' not in b and 'name="zip"' not in b
    assert 'At-Home Pet Vaccinations NYC | $75 | PetVax'==docs['/'].name
    print(len(files),'files,',sum(len(d.links) for d in docs.values()),'local references passed')
