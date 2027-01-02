"""Browser regression checks with a local fixture and no production calls."""
from shutil import which
from playwright.sync_api import sync_playwright

def product(name, prices):
    return dict(name=name,sizes=[dict(size=k,price=v) for k,v in prices.items()])

adult=product('Bootleg',dict(S=990,XL=1040,**{'4XL':1230,'5XL':1390}))
kids=product('Kids',dict(S=590,M=590,L=590,XL=640))
data=dict(catalog=[adult]*4+[kids],dates=['2027-01-01','2027-01-08','2027-01-11'])

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    for width in (375,430,1280):
        page=browser.new_page(viewport=dict(width=width,height=800))
        page.route('**/*',lambda r:r.fulfill(body='<html></html>',content_type='text/html'))
        page.goto('https://shop.test/')
        page.add_style_tag(path='manual-orders.css')
        page.evaluate("""data=>{
          window.me={role:'admin'}
          window.API='/api/inbox'
          window.$=id=>document.getElementById(id)
          window.api=async()=>({rows:[]})
          window.fetch=async()=>({json:async()=>data})
        }""",data)
        page.add_script_tag(path='manual-orders.js')
        page.evaluate('orderBuilder(()=>{})')
        size=page.locator('#moItems select').nth(2)
        size.select_option(label='4XL')
        assert '1,230' in page.inner_text('#moSave')
        page.click('#moAdd')
        page.locator('#moItems select').nth(5).select_option(label='5XL')
        assert '2,620' in page.inner_text('#moSave')
        page.select_option('#moModel','4')
        assert page.locator('#moItems select').first.input_value()=='เด็ก'
        assert size.locator('option').all_inner_texts()==['S','M','L','XL']
        size.select_option(label='XL')
        assert '1,230' in page.inner_text('#moSave')
        page.fill('[name=discount]','1230')
        assert page.is_disabled('#moSave')
        page.click('[name=payment_status][value=paid]')
        assert page.is_enabled('#moSave') and page.locator('[name=confirmed]').evaluate('e=>e.required')
        assert page.eval_on_selector('.moBody','e=>e.scrollWidth<=e.clientWidth')
        page.evaluate("""async()=>{
          document.querySelector('#manualOrder').close()
          document.querySelector('#manualOrder')?.remove()
          await orderBuilder(()=>{}, {detail:{p:0,package:'Bootleg + Kids',items:[[0,1,1,0],[1,0,2,4]]}})
        }""")
        assert page.locator('#moItems select').nth(3).input_value()=='เด็ก'
        assert page.input_value('[name=unit_price]')==''
        assert page.locator('[name=payment_status]').first.is_checked()
        assert page.input_value('[name=parcel_line_uid]')==''
        page.close()
    browser.close()
