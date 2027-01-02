"""Check customer review flow without an actual LINE push or real order."""
from pathlib import Path
from shutil import which
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright


def serve(route):
    path = urlparse(route.request.url).path
    if path == '/api/design/review':
        data = route.request.post_data_buffer
        assert b'fixture-token' in data
        if b'\r\nview\r\n' in data:
            return route.fulfill(json=dict(id='SJ0123456789',version=2,state='waiting',lines=['ดำ XL'],back=True))
        for action in ('changes','approved'):
            if ('\r\n'+action+'\r\n').encode() in data:
                decisions.append(action)
                return route.fulfill(json={'ok':True})
        return route.fulfill(path='apple-touch-icon.png')
    file = Path(path.lstrip('/'))
    if file.is_file():
        return route.fulfill(path=file)
    route.abort()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    for width in (375,430,1280):
        page = browser.new_page(viewport=dict(width=width,height=800))
        page.set_default_timeout(6000)
        page.route('**/*',serve)
        decisions = []
        page.goto('https://saijaitshirt.com/design/review.html#fixture-token')
        page.click('[value=approved]')
        assert not decisions
        assert page.locator('figure img').count()==2
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if width==430:
            page.fill('#note','ขอขยับตำแหน่ง')
            page.click('[value=changes]')
        else:
            page.check('#checked')
            page.click('[value=approved]')
        page.wait_for_selector('form',state='hidden')
        assert decisions==['changes' if width==430 else 'approved']
        page.close()
    browser.close()
