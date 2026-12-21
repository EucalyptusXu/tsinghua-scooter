"""Exercise two separate origins with a synthetic browser identity."""
import json, shutil, tempfile, threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kw):super().__init__(*args,directory='game',**kw)
 def log_message(self,*args):pass
def site(page):
 server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
 threading.Thread(target=server.serve_forever,daemon=True).start()
 page.goto(f'http://127.0.0.1:{server.server_port}/transfer.html')
 return server
with sync_playwright() as p,tempfile.TemporaryDirectory() as tmp:
 browser=p.chromium.launch(executable_path=shutil.which('chromium'))
 old=browser.new_page()
 new=browser.new_page()
 a,b=site(old),site(new)
 data={'campus.racer':'a'*64,'campus.audio':'{}','tsinghua.market.v24':json.dumps(dict(balance=240,stock=[1,0,0,1],first={},best={},discoveries={'found':True}))}
 old.evaluate('d=>Object.assign(localStorage,d)',data)
 old.fill('#pass','test-password')
 with old.expect_download() as d:old.click('#save')
 path=tmp+'/test.scooter'
 d.value.save_as(path)
 new.set_input_files('#file',path)
 new.fill('#pass','wrong-password')
 new.click('#restore')
 new.get_by_text('操作失败',exact=False).wait_for()
 assert new.evaluate('localStorage.length')==0
 new.fill('#pass','test-password')
 new.click('#restore')
 new.get_by_text('已恢复',exact=False).wait_for()
 assert new.evaluate('({...localStorage})')==old.evaluate('({...localStorage})')==data
 a.shutdown()
 b.shutdown()
 print('Transfer OK')
