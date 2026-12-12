"""Check generated HTML without a browser or making form submissions."""
from html.parser import HTMLParser
from pathlib import Path
from xml.etree import ElementTree
from urllib.parse import urlsplit
import json,os,subprocess,sys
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
    art=json.loads(Path('office/src/lib/animations.json').read_text())
    assert len(set(art['dogs']))==len(art['dogs'])==10
    assert all(urlsplit(u).netloc=='res.cloudinary.com' and u.startswith('https://') and u.endswith('.svg')
               for u in [art['main'],*art['dogs']])
    home=(out/'index.html').read_text()
    assert home.count('class="mascot"')==4 and all(u in home for u in art['dogs'])
    for i,url in enumerate([art['main'],*art['dogs']]):
        if i: assert f'/petvax/{i:02}-dog-' in url
        name=f'dog-{i}.svg' if i else 'visit.svg'
        svg=ElementTree.parse(out/'assets'/name).getroot()
        assert svg.attrib['viewBox']==('0 0 640 480' if i else '0 0 560 315')
        ns='{http://www.w3.org/2000/svg}'
        assert [el.tag for el in svg.iter()]==[ns+'svg',ns+'image']
        assert svg[0].attrib['href'].startswith('data:image/jpeg;base64,')
        assert set(svg[0].attrib)=={'width','height','href'}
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
        doc=Check()
        doc.feed(s)
        assert doc.count==1 and doc.canonical=='https://www.petvax.org'+route and doc.graph[2]['url']==doc.canonical
        assert ('noindex' in s)==(mode=='preview') and s.count('gtm.js?id=')==int(mode!='preview')
        assert not any(x in s for x in ['surrounding neighborhoods','Albany','tailwindcss.com','additional vaccine costs','@action','@provider'])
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
    assert 'Hell’s Kitchen' in b and 'Chelsea' not in b
    assert len(docs['/faq/'].graph[2]['mainEntity'])==15
    print(len(files),'files,',sum(len(d.links) for d in docs.values()),'local references passed')
