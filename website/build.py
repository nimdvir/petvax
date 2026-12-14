"""Build only approved public routes. Default output is a non-sending, noindex preview."""
from pathlib import Path
import os, json, shutil, re
from html import escape as esc
from content import pages, faq

here=Path(__file__).resolve().parent
root=here.parent
art_dir=here/'art'
out=root/'_site'
if out.exists():
    if out.is_symlink() or not (out/'.petvax-build').is_file():
        raise RuntimeError('Use an empty build destination')
    shutil.rmtree(out)
out.mkdir()
(out/'.petvax-build').touch()
mode=os.environ.get('PETVAX_BOOKING','preview')
assert mode in ('preview','office','legacy')
preview=mode=='preview'
base='https://www.petvax.org'
facts=dict(name='PetVax',area='Hell’s Kitchen and surrounding neighborhoods',phone='+13476440551',price=75,url=base)
area,phone,price=facts['area'],facts['phone'],f"${facts['price']}"
def write(path,content):
    file=out/path.lstrip('/')
    file.parent.mkdir(parents=True,exist_ok=True)
    file.write_text(content)
for asset in ('logo-small.jpeg','visit.jpg'):
    (out/'assets').mkdir(exist_ok=True)
    shutil.copyfile(root/'assets'/asset,out/'assets'/asset)
for file in ('site.css','site.js'):
    shutil.copyfile(here/file,out/file)
shutil.copyfile(root/'CNAME',out/'CNAME')
index=(root/'index.html').read_text()
gtm='' if preview else re.search('<!-- Google Tag Manager -->.*?<!-- End Google Tag Manager -->',index,re.S)[0]
tracking='' if preview else '<noscript><iframe title="Tag manager" src="https://www.googletagmanager.com/ns.html?id=GTM-NHCC2BZN" hidden></iframe></noscript>'
art=json.loads((art_dir/'animations.json').read_text())
shutil.copyfile(art_dir/'visit.svg',out/'assets/visit.svg')
shutil.copyfile(art_dir/'pet-art.js',out/'pet-art.js')
(out/'pet-art').mkdir()
for i in range(1,len(art['pets'])+1):
    for name in (f'{i:02}.svg',f'{i:02}-still.svg'):
        shutil.copyfile(art_dir/'pet-art'/name,out/'pet-art'/name)
loader='<div id="loading" role="status" hidden><span></span></div>'
motion='<button hidden id="motion" type="button">Pause animations</button>'
portrait=f'<figure><img src="/assets/visit.svg" alt="Michael Christian Anderson, LVT, VTS with two small dogs" width="560" height="315" id="visit" data-animation="{esc(art["main"])}"><figcaption>{motion}</figcaption></figure>'
accent='<span class="mascot" aria-hidden="true"></span>'
def divider(kind=''):
    return f'<div class="pet-divider" aria-hidden="true"><span class="mascot" data-kind="{kind}"></span></div>'
cta=f'<a href="sms:{phone}" class="button">Text Us to Book</a>'
actions=f'<div class="actions">{cta}<a href="/book.html">Request a visit online</a></div>'
pages['/guides/leptospirosis-nyc/']=('Leptospirosis vaccination in NYC',
    'Bring your dog’s vaccine record and ask your veterinarian whether leptospirosis is listed and when to review it.',
    [('What to bring','Check whether your dog’s record names leptospirosis separately or lists it in a combination product. Bring the record so the clinician can check what was given.'),
    ('Questions for a city walk','Tell the clinician about parks, puddles and other places your dog explores. Ask your veterinarian how your dog’s history affects the next visit.')])
pages['/faq/']=('Questions about house calls','Check service limits, visit preparation, paperwork and scheduling before you request an appointment.',[])
pages['/book.html']=('Request an appointment',f'{price} per visit includes the house call, a pre-vaccination health exam and one vaccine for one pet. Each additional vaccine is {price}. Your vaccination certificate is emailed within 24 hours of vaccination.',[])
pages['/']=('At-home pet vaccinations in Hell’s Kitchen',f'At-home dog and cat vaccinations in {area}, Manhattan. {price} per visit includes a pre-vaccination health exam and one vaccine. Additional vaccines {price} each. Certificate emailed within 24 hours.',[])
for species in ('dog','cat'):
    pages[f'/guides/{species}-breeds/']=(f'{species.title()} breeds and home visits',f'Find a breed or coat type and prepare for a {species} vaccination visit in a Manhattan apartment.',[])

def breeds(kind):
    data=json.loads((art_dir/'breeds.json').read_text())
    labels=''.join(f'<li>{esc(v)}</li>' for v in data[kind]+data['other'])
    text='<p>For short-nosed dogs such as French Bulldogs and Pugs, describe how they cope with excitement. For a small dog such as a Chihuahua or Yorkie, explain how they prefer to be handled. For a large or energetic dog, plan a little space away from the entryway.</p>' if kind=='dog' else '<p>Domestic shorthair, medium hair and longhair describe coat types. A shelter record may use DSH, DMH or DLH. For a Maine Coon or Ragdoll, leave space for a large carrier. Tell us if your cat hides from unfamiliar people.</p>'
    text+=divider(kind)+f'<p>Breed alone does not set a vaccine schedule. You can enter a mix, an unlisted name or “Unknown” at intake.</p><label>Find a {kind} breed<input type="search" id="find"></label><output id="matches" aria-live="polite"></output><ul id="breeds">{labels}</ul>'
    if kind=='cat':
        return text+'<p>These examples are alphabetical. The city dog licensing data cannot establish cat breed popularity.</p>'
    d=json.loads((here/'dogs.json').read_text())
    rows=''.join(f'<tr><td>{esc(label)}</td><td>{count}</td></tr>' for label,count in d['labels'])
    return text+f"""<h2>What local license records show</h2>
    <p>The NYC {d['year']} extract contains {sum(d['totals'].values()):,} active license periods across 10019 ({d['totals']['10019']:,}) and 10036 ({d['totals']['10036']:,}). The latest issue date in these records is December 31, 2025.</p>
    <table><caption>Most frequent labels in the two ZIP codes</caption><thead><tr><th scope="col">Recorded label</th><th scope="col">License periods</th></tr></thead><tbody>{rows}</tbody></table>
    <p>Renewals can count the same dog twice. Unlicensed dogs are absent. These ZIP codes include areas outside Hell’s Kitchen. We kept unknowns and counted crossbreeds under their recorded names, separately from purebred labels.</p>
    <a href="https://data.cityofnewyork.us/Health/NYC-Dog-Licensing-Dataset/nu7n-tubp">NYC Dog Licensing Dataset</a> · Retrieved {d['date']}"""

def questions(n):
    return ''.join((divider() if i and i%5==0 else '') +
                   f'<details><summary>{esc(q)}</summary><p>{esc(a)}</p></details>'
                   for i,(q,a) in enumerate(faq[:n]))
def booking():
    provider={'preview':'Preview only. Sending is disabled.','legacy':'FormSubmit will forward your request to PetVax.','office':'PetVax Office will store your request.'}[mode]
    action={'preview':'#','legacy':'https://formsubmit.co/petvaxnyc@gmail.com','office':'https://office.petvax.org/api/public/leads'}[mode]
    form=(here/'book.html').read_text().replace('@action',action).replace('@mode',mode).replace('@provider',provider).replace('@lock','disabled' if preview else '').replace('id="request"',f'id="request" data-price="{price}"')
    if mode=='legacy':
        form=form.replace('</form>',f'<input type="hidden" name="_next" value="{base}/confirmation-booking.html"><input type="hidden" name="_captcha" value="true"><input type="hidden" name="_subject" value="New PetVax Appointment Booking!"><input type="hidden" name="_template" value="table"></form>')
    if mode=='office':
        form=form.replace('action="'+action+'"','data-endpoint="'+action+'" action="#"').replace('type="submit"', 'type="submit" disabled')+'<noscript>Text PetVax to request a visit without JavaScript.</noscript>'
    return form+'<p id="thanks" hidden tabindex="-1" class="tint">Request received. Your visit is not confirmed yet. PetVax will contact you to agree on a time.</p>'
def link(path):
    return f'<a href="{path}">{esc(pages[path][0])}</a>'
def home():
    cards=''.join(f'<a href="/services/{slug}/"><span>0{i} ↗</span><h3>{name}</h3>{desc}</a>' for i,(slug,name,desc) in enumerate([
        ('dog-vaccinations','Dog vaccines','Plan for boosters, a new puppy or a daycare deadline.'),
        ('cat-vaccinations','Cat vaccines','Keep your cat in familiar surroundings for the visit.'),
        ('microchipping','Microchipping','Check existing records and ask about chip registration.')],1))
    return f"""<div class="hero"><div><span class="eyebrow">House calls · Manhattan, NYC</span>
    <h1>{pages['/'][0]}</h1><p><strong>{price} per visit</strong> for your dog or cat, including:</p><ul><li>At-home veterinary visit</li><li>Pre-vaccination health exam to make sure your pet is healthy enough to receive the vaccine</li><li>One vaccine</li><li>Vaccination certificate emailed within 24 hours of vaccination</li></ul><p><strong>Each additional vaccine is {price}.</strong></p>{actions}<p class="fine">Texting preferred: <a href="sms:{phone}">(347) 644-0551</a>.</p></div>{portrait}</div>
    <div class="strip"><strong>{accent}Serving Hell’s Kitchen and surrounding neighborhoods in Manhattan, NYC</strong></div>
    <section id="services"><p class="eyebrow">Our services</p><h2 class="accented">Care in familiar surroundings{accent}</h2><div class="cards">{cards}</div></section>
    {divider()}<section class="tint" id="about"><h2>How a visit with Michael Christian Anderson, LVT, VTS works</h2>
    <ol><li><strong>Text us:</strong> Arrange your at-home vaccination appointment and confirm the time.</li><li><strong>We come to you:</strong> We examine your pet and administer the appropriate vaccine if your pet is healthy enough.</li><li><strong>Receive your certificate:</strong> We email your vaccination certificate within 24 hours of vaccination.</li></ol>
    {link('/about/')} · {link('/service-area/hells-kitchen/')}</section>
    <section id="schedules"><h2 class="accented">Before you book{accent}</h2>{questions(5)}<p>{link('/faq/')}</p></section>
    <section id="contact-form"><h2 class="accented">Ready for a house call?{accent}</h2><p>Serving {area} in Manhattan, NYC. Text us to arrange your visit.</p>{actions}</section>"""
refs={'/services/rabies-vaccination/':('https://www.nyc.gov/site/doh/health/health-topics/rabies.page','NYC Health on rabies'),'/guides/leptospirosis-nyc/':('https://www.aaha.org/resources/2022-aaha-canine-vaccination-guidelines/','AAHA canine vaccination guidelines')}
def body(path):
    title,desc,sections=pages[path]
    if path=='/':return home()
    control='' if path=='/about/' else motion
    x=f'<article><div class="article-top"><span><a href="/">Home</a> / PetVax NYC</span>{control}</div><h1>{esc(title)}</h1><p class="lede">{esc(desc)}</p>'
    if path=='/about/':x+=portrait
    if path=='/book.html':x+=booking()+divider()
    if path=='/faq/':x+=questions(len(faq))
    if '-breeds/' in path:x+=breeds(path.split('/')[2].split('-')[0])
    kind='dog' if any(t in path for t in ('/dog-','/puppy-','/leptospirosis-')) else 'cat' if any(t in path for t in ('/cat-','/kitten-')) else ''
    for i,(h,p) in enumerate(sections):
        if i==1:x+=divider(kind)
        x+=f'<h2>{esc(h)}</h2><p>{esc(p)}</p>'
    if path in refs:x+='<a href="{}">{}</a>'.format(*refs[path])
    if path=='/privacy/':
        x+='<p>When enabled, Google Tag Manager loads measurement tools. Avoid including private details in links. Contact us about your privacy choices.</p>'
    if path!='/book.html':x+=f'<p class="tint">Serving {area} in Manhattan, NYC. {price} per visit includes a pre-vaccination health exam and one vaccine. Each additional vaccine is {price}. Your vaccination certificate is emailed within 24 hours of vaccination. <a href="/pricing/">Pricing details</a></p>'+actions
    else:x+=f'<p>Texting is preferred. <a href="sms:{phone}">Text us at (347) 644-0551</a> to arrange a visit.</p>'
    return x+'</article>'

def schema(path,title):
    url=base+path
    org={'@id':base+'/#practice'}
    graph=[{**org,'@type':['VeterinaryCare','Organization'],'name':facts['name'],'url':base+'/','telephone':phone,'areaServed':area+', Manhattan, New York','makesOffer':{'@type':'Offer','priceCurrency':'USD','price':facts['price'],'itemOffered':{'@type':'Service','name':'At-home visit, pre-vaccination health exam and one vaccine','description':'Vaccination certificate emailed within 24 hours of vaccination. Each additional vaccine is $75.'}}},
        {'@type':'WebSite','@id':base+'/#site','url':base+'/','name':'PetVax','publisher':org},
        {'@type':'WebPage','@id':url+'#page','url':url,'name':title,'isPartOf':{'@id':base+'/#site'}}]
    if path!='/':
        graph.append({'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':i,'name':n,'item':u} for i,(n,u) in enumerate([('Home',base+'/'),(title,url)],1)]})
    if path.startswith('/services/'):graph.append({'@type':'Service','name':title,'provider':org,'areaServed':area+', Manhattan','url':url})
    if path=='/faq/':
        graph[2].update({'@type':'FAQPage','mainEntity':[{'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a}} for q,a in faq]})
    return json.dumps({'@context':'https://schema.org','@graph':graph},ensure_ascii=False)

guides=''.join('<li>'+link(path)+'</li>' for path in pages if path.startswith(('/guides/','/vaccination-','/services/rabies')))
for path,(title,desc,_) in pages.items():
    url=base+path
    robots='<meta name="robots" content="noindex,nofollow">' if preview else ''
    mobile='' if path=='/book.html' else f'<div class="mobile">{cta}<a href="/book.html">Book online</a></div>'
    write(path+('index.html' if path.endswith('/') else ''),f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)} | PetVax NYC</title>{robots}<meta name="description" content="{esc(desc)}"><link rel="canonical" href="{url}">
<meta property="og:title" content="{esc(title)} | PetVax NYC"><meta property="og:type" content="website"><meta property="og:url" content="{url}">
<meta property="og:description" content="{esc(desc)}"><meta property="og:image" content="{base}/assets/visit.jpg"><meta name="twitter:card" content="summary_large_image">
<link rel="alternate" type="application/json" title="PetVax business information" href="/api/public/business-info.json"><link rel="icon" href="/assets/logo-small.jpeg"><link rel="stylesheet" href="/site.css"><link rel="modulepreload" href="/pet-art.js"><script type="module" src="/site.js"></script>
<script type="application/ld+json">{schema(path,title)}</script>{gtm}</head><body>{tracking}<a class="skip" href="#main">Skip to content</a>
<header><a class="brand" href="/">PetVax</a><nav aria-label="Main"><a href="/#services">Services</a><a href="/pricing/">Pricing</a><a href="/about/">Michael Christian Anderson, LVT, VTS</a><a href="/service-area/">Area</a><a href="/faq/">FAQ</a></nav>{cta}</header>
<main id="main">{body(path)}<details><summary>Pet owner guides and records</summary><ul>{guides}</ul></details></main>
<footer><p><b>PetVax · {area}, NYC</b><br>For emergencies, contact an emergency animal hospital.</p>
<nav aria-label="Footer"><a href="/contact/">Contact</a><a href="sms:{phone}">Text (347) 644-0551</a><a href="/privacy/">Privacy</a></nav></footer>{mobile}{loader}</body></html>""")
for file in root.glob('confirmation*.html'):
    # Preserve legacy URLs without implying that a click reached the practice.
    msg='Request submitted. Wait for PetVax to confirm the visit.' if file.name=='confirmation-booking.html' else 'Please contact PetVax to confirm your visit.'
    write(file.name,f'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Next steps | PetVax</title><link rel="stylesheet" href="/site.css"><main><h1>Next steps</h1><p>{msg}</p><a href="/">Return home</a></main></html>')
# Keep search discovery independent of model-training preferences.
training=''.join(f'User-agent: {bot}\nDisallow: /\n\n' for bot in ('GPTBot','ClaudeBot','Google-Extended'))
write('robots.txt','User-agent: *\nDisallow: /\n' if preview else training+(root/'robots.txt').read_text())
info={
    'version':1,'name':facts['name'],'url':base+'/','phone':phone,'verifiedOn':'2026-12-12',
    'serviceArea':area+', Manhattan, NYC','services':['At-home dog and cat vaccinations','Microchipping'],
    'offer':{'currency':'USD','price':facts['price'],'includes':'Home visit, pre-vaccination health exam and one vaccine for one pet; vaccination certificate emailed within 24 hours of vaccination','additionalVaccinePrice':facts['price']},
    'requestUrl':base+'/book.html','requiresConfirmation':True,'emergencyCare':False
}
write('api/public/business-info.json',json.dumps(info,ensure_ascii=False,indent=2)+'\n')
write('sitemap.xml','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'<url><loc>{base}{p}</loc></url>\n' for p in pages)+'</urlset>\n')
write('llms.txt',f'# PetVax\n\nAt-home dog and cat vaccinations and microchipping in {area}, Manhattan, NYC. {price} per visit includes the house call, a pre-vaccination health exam and one vaccine. Each additional vaccine is {price}. A vaccination certificate is emailed within 24 hours of vaccination. Text {phone} to book (preferred). Requests require confirmation. No emergencies.\n\n'+''.join(f'- [{title}]({base}{p})\n' for p,(title,_,_) in pages.items()))
print(mode,len(pages),'public routes')
