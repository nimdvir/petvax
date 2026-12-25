"""Print a submission plan. Send only explicitly requested, published canonical URLs."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen
from xml.etree import ElementTree

from business import business

# Public ownership marker, never reused as a credential.
KEY = "52a17a4589ca44c7a9689148c72b4d70"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("paths", nargs="+", help="Changed canonical paths, e.g. / /pricing/")
    parser.add_argument("--submit", action="store_true", help="Verify live files and notify IndexNow")
    args = parser.parse_args()
    site = Path(__file__).resolve().parents[1] / "_site"
    base = business.base
    if not (site / (KEY + ".txt")).is_file():
        parser.error("Build production with PETVAX_BOOKING=legacy python3 website/build.py first")
    sitemap = (site / "sitemap.xml").read_bytes()
    public = {el.text for el in ElementTree.fromstring(sitemap).iterfind(".//{*}loc")}
    urls = list(dict.fromkeys(base + p for p in args.paths))
    if not set(urls) <= public:
        parser.error("Only canonical public paths from sitemap.xml are accepted")
    print(*urls, sep="\n")
    if not args.submit:
        return
    for path in ["/" + KEY + ".txt", "/sitemap.xml", *args.paths]:
        filename = path[1:] + ("index.html" if path.endswith("/") else "")
        with urlopen(base + path, timeout=20) as response:
            if (response.status != 200 or response.url != base + path
                    or response.read() != (site / filename).read_bytes()):
                parser.error(f"Production mismatch at {path}. No submission sent.")
    data = {"host": urlsplit(base).hostname, "key": KEY, "urlList": urls}
    request = Request("https://api.indexnow.org/indexnow", data=json.dumps(data).encode(),
                      headers={"Content-Type": "application/json"})
    with urlopen(request, timeout=20) as response:
        print("IndexNow HTTP", response.status)


if __name__ == "__main__":
    main()
