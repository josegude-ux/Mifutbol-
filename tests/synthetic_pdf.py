"""Synthetic PDF fixture. No names or records of real players."""
from io import BytesIO
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4

def make_acta(team,round_no=14):
    out=BytesIO()
    c=canvas.Canvas(out,pagesize=A4)
    H=A4[1]
    def tx(s,x,y,size=10):
        c.setFont('Helvetica',size)
        c.setFillColorRGB(0,0,0)
        c.drawString(x,H-y-size/2,s)
    def roster(first,count,incidents=False):
        for i in range(count+1):
            y=60+i*60
            c.setStrokeColorRGB(.74,.74,.74)
            c.setLineWidth(1)
            c.line(32,H-y,563,H-y)
        for i in range(count):
            y=80+i*60
            num=first+i
            tx(str(num),43,y)
            tx('DEMO, JUGADOR '+str(num),85,y-4)
        if incidents:
            tx("(10')",86,90)
            c.setFillColorRGB(1,.60,0)
            c.rect(85,H-148,193,18,stroke=0,fill=1)
            tx("(30')",86,155)
        c.showPage()
    tx('TEMPORADA 2026-2027 - PREFERENTE JUVENIL',80,385)
    tx('GRUPO 5 - JORNADA '+str(round_no),195,410)
    tx('05-12-2026 / 18:00',246,435)
    tx('1 - 0',279,520)
    tx('RESULTADO',264,545)
    tx(team,80,730)
    tx('Demo rival',340,730)
    tx('TITULARES',32,655)
    c.showPage()
    roster(1,11,True)
    tx('SUPLENTES',32,700); c.showPage()
    roster(12,2)
    tx('SUSTITUCIONES',32,70)
    tx('12',40,220);tx("46'",235,235);tx('1',40,255)
    c.showPage()
    tx('GOLES',32,260)
    tx('1 - 0',125,355);tx("(10')",216,355);tx('DEMO, JUGADOR 1',244,355)
    c.showPage();c.save()
    return out.getvalue()
