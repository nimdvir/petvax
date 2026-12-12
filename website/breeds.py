"""Only fetch grouped counts. No dog or owner records are downloaded."""
import json, urllib.parse, urllib.request, datetime
from pathlib import Path

def rows(fields, group, where):
    params = urllib.parse.urlencode({'$select':fields, '$group':group, '$where':where, '$limit':5000})
    url='https://data.cityofnewyork.us/resource/nu7n-tubp.json?'+params
    with urllib.request.urlopen(url, timeout=40) as res:
        result=json.load(res)
    assert len(result)<5000 and result
    return result

if __name__=='__main__':
    where="zipcode in ('10019','10036')"
    periods=rows('extract_year,zipcode,count(*) as n,min(licenseissueddate) as first,max(licenseissueddate) as last','extract_year,zipcode',where)
    print(periods)
    # Do not call a midyear release a completed calendar year.
    year=max(r['extract_year'] for r in periods)
    assert year=='2026' and max(r['last'] for r in periods if r['extract_year']==year).startswith('2025-12-31'), 'Review release coverage before updating'
    data=rows('breedname,zipcode,count(*) as n','breedname,zipcode',where+f" and extract_year='{year}'")
    sums={z:sum(int(r['n']) for r in periods if r['zipcode']==z and r['extract_year']==year) for z in ['10019','10036']}
    counts={}
    for row in data:
        label=(row.get('breedname') or '').strip() or 'Missing'
        byzip=counts.setdefault(label,{'10019':0,'10036':0})
        byzip[row['zipcode']]+=int(row['n'])
    assert all(n and sum(c[z] for c in counts.values())==n for z,n in sums.items())
    ordered=sorted(counts.items(),key=lambda pair:(-sum(pair[1].values()),pair[0]))
    print(sums,ordered[:12])
    # Suppress small cells from the public summary. All rows count toward the denominator.
    summary=dict(date=datetime.date.today().isoformat(),year=year,totals=sums,labels=[(l,sum(c.values())) for l,c in ordered if sum(c.values())>=10][:12])
    Path(__file__).with_name('dogs.json').write_text(json.dumps(summary,indent=2)+'\n')
