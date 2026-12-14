"""Check generated HTML without a browser or making form submissions."""
from html.parser import HTMLParser
from pathlib import Path
from xml.etree import ElementTree
from urllib.parse import urlsplit
import base64,json,os,subprocess,sys
os.chdir(Path(__file__).resolve().parent.parent)
out=Path('_site')
class Check(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links=[]
        self.ids=set()
        self.count=0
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
        if tag=='h1': self.count+=1
        if tag=='title': self.title=True
        if tag=='link' and a.get('rel')=='canonical': self.canonical=a['href']
        if tag=='script' and a.get('type')=='application/ld+json':self.schema=True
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
    routes={urlsplit(e.text).path for e in ElementTree.parse(out/'sitemap.xml').iterfind('.//{*}loc')}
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
    assert set(info)=={'version','name','url','phone','verifiedOn','serviceArea','services','offer','requestUrl','requiresConfirmation','emergencyCare'}
    if mode!='preview':
        from urllib.robotparser import RobotFileParser
        bots=RobotFileParser()
        bots.parse((out/'robots.txt').read_text().splitlines())
        for bot in ['Googlebot','Bingbot','OAI-SearchBot','Claude-SearchBot','PerplexityBot']:
            assert bots.can_fetch(bot,info['url']),bot
        for bot in ['GPTBot','ClaudeBot','Google-Extended']:
            assert not bots.can_fetch(bot,info['url']),bot
    docs={}
    for route in routes:
        filename=route[1:]+('index.html' if route.endswith('/') else '')
        s=(out/filename).read_text()
        assert 'class="pet-divider"' in s and 'class="mascot"' in s
        assert 'type="module" src="/site.js?v=20261214"' in s and not any(url in s for url in art['pets'])
        assert s.count('id="motion"')==s.count('id="loading"')==1
        assert 'Michael' not in s.replace('Michael Christian Anderson, LVT, VTS', ''), route
        assert 'Michael Christian Anderson, LVT, VTS' in s, route
        assert 'class="site-header" id="navbar"' in s and 'class="header-phone" href="sms:+13476440551"' in s, route
        assert 'class="header-menu" id="mobile-menu"' in s and '<a href="/about/">About</a>' in s, route
        doc=Check()
        doc.feed(s)
        assert doc.count==1 and doc.canonical=='https://www.petvax.org'+route and doc.graph[2]['url']==doc.canonical
        assert ('noindex' in s)==(mode=='preview') and s.count('gtm.js?id=')==int(mode!='preview')
        assert not any(x in s for x in ['Hell’s Kitchen only','Albany','tailwindcss.com','@action','@provider'])
        docs[route]=doc
    assert len(routes)==len(set(d.name for d in docs.values()))>=20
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
    assert 'class="hero-number">(347) 644-0551' in home and 'href="sms:+13476440551"' in home
    assert 'id="schedules"' in home and 'Puppy vaccine schedule' in home and 'Cat vaccines' in home
    assert 'michael2.jpg' in files or 'assets/michael2.jpg' in files
    css=(out/'site.css').read_text()
    assert '.site-header{position:sticky;top:0' in css and 'overflow-wrap:anywhere' not in css
    assert 'Pre-vaccination health exam' in home and 'Check the service area' not in home
    assert info['offer']['additionalVaccinePrice']==75 and 'surrounding neighborhoods' in info['serviceArea']
    assert len(docs['/faq/'].graph[2]['mainEntity'])==16
    print(len(files),'files,',sum(len(d.links) for d in docs.values()),'local references passed')
