# Abre un .docx en LibreOffice headless, actualiza el índice y exporta .docx + .pdf
import sys, os, time, subprocess, uno
from com.sun.star.beans import PropertyValue
def P(n, v): p = PropertyValue(); p.Name = n; p.Value = v; return p
src, out_docx, out_pdf = map(os.path.abspath, sys.argv[1:4])
import tempfile; prof = uno.systemPathToFileUrl(tempfile.mkdtemp(prefix="lo_profile_"))
proc = subprocess.Popen(["soffice", "--headless", "--invisible", "--norestore", f"-env:UserInstallation={prof}",
                         "--accept=socket,host=127.0.0.1,port=2083;urp;"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
ctx = uno.getComponentContext()
res = ctx.ServiceManager.createInstanceWithContext("com.sun.star.bridge.UnoUrlResolver", ctx)
for _ in range(60):
    try: rctx = res.resolve("uno:socket,host=127.0.0.1,port=2083;urp;StarOffice.ComponentContext"); break
    except Exception: time.sleep(0.5)
desk = rctx.ServiceManager.createInstanceWithContext("com.sun.star.frame.Desktop", rctx)
doc = desk.loadComponentFromURL(uno.systemPathToFileUrl(src), "_blank", 0, (P("Hidden", True),))
idx = doc.getDocumentIndexes()
for i in range(idx.getCount()): idx.getByIndex(i).update()
doc.refresh()
idx = doc.getDocumentIndexes()
for i in range(idx.getCount()): idx.getByIndex(i).update()
doc.storeToURL(uno.systemPathToFileUrl(out_docx), (P("FilterName", "MS Word 2007 XML"),))
doc.storeToURL(uno.systemPathToFileUrl(out_pdf), (P("FilterName", "writer_pdf_Export"),))
doc.close(True)
try: desk.terminate()
except Exception: pass
proc.wait(timeout=30)
print("ok")
