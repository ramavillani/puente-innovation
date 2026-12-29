from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph, Table, TableStyle


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = Path(__file__).with_name("modelo-cotizacion-turismo-el-puente.pdf")
LOGO = ROOT / "frontend" / "public" / "tep-logo.png"
FONT_DIR = Path("/usr/share/fonts/truetype/dejavu")

pdfmetrics.registerFont(TTFont("DejaVu", str(FONT_DIR / "DejaVuSans.ttf")))
pdfmetrics.registerFont(TTFont("DejaVu-Bold", str(FONT_DIR / "DejaVuSans-Bold.ttf")))
pdfmetrics.registerFont(TTFont("DejaVu-Condensed-Bold", str(FONT_DIR / "DejaVuSansCondensed-Bold.ttf")))

NAVY = colors.HexColor("#0B2238")
RED = colors.HexColor("#C4262D")
INK = colors.HexColor("#1E3347")
MUTED = colors.HexColor("#738396")
PALE = colors.HexColor("#F3F6F8")
LINE = colors.HexColor("#D8E0E6")
PAGE_W, PAGE_H = A4
LEFT, RIGHT = 44, PAGE_W - 44
WIDTH = RIGHT - LEFT


def paragraph(text: str, size=10, color=INK, font="DejaVu", leading=None, align=TA_LEFT):
    return Paragraph(text, ParagraphStyle(
        "p", fontName=font, fontSize=size, leading=leading or size * 1.45,
        textColor=color, alignment=align, spaceAfter=0,
    ))


def draw_paragraph(pdf, text, x, top, width, size=10, color=INK, font="DejaVu", leading=None):
    item = paragraph(text, size, color, font, leading)
    _, height = item.wrap(width, PAGE_H)
    item.drawOn(pdf, x, top - height)
    return top - height


def draw_label_value(pdf, label, value, x, top, width):
    draw_paragraph(pdf, label.upper(), x, top, width, 7.2, MUTED, "DejaVu-Bold", 9)
    return draw_paragraph(pdf, value, x, top - 13, width, 10, INK, "DejaVu-Bold", 14)


def main():
    pdf = canvas.Canvas(str(OUTPUT), pagesize=A4)
    pdf.setTitle("Modelo de cotización · Turismo El Puente")
    pdf.setAuthor("Turismo El Puente S. A.")

    # Encabezado de marca y número de documento.
    pdf.drawImage(str(LOGO), LEFT, PAGE_H - 91, width=79, height=38, preserveAspectRatio=True, mask="auto", anchor="c")
    pdf.setFont("DejaVu-Bold", 11)
    pdf.setFillColor(NAVY)
    pdf.drawString(LEFT + 91, PAGE_H - 62, "TURISMO EL PUENTE")
    pdf.setFont("DejaVu", 7)
    pdf.setFillColor(MUTED)
    pdf.drawString(LEFT + 91, PAGE_H - 75, "S. A.  ·  TRANSPORTE TURÍSTICO Y CORPORATIVO")
    pdf.setFont("DejaVu-Bold", 8)
    pdf.setFillColor(RED)
    pdf.drawRightString(RIGHT, PAGE_H - 47, "MODELO · CAMPOS A COMPLETAR")
    pdf.setFont("DejaVu-Condensed-Bold", 23)
    pdf.setFillColor(NAVY)
    pdf.drawRightString(RIGHT, PAGE_H - 72, "COTIZACIÓN")
    pdf.setFont("DejaVu-Bold", 10)
    pdf.setFillColor(INK)
    pdf.drawRightString(RIGHT, PAGE_H - 89, "C-00001")
    pdf.setStrokeColor(RED)
    pdf.setLineWidth(2.4)
    pdf.line(LEFT, PAGE_H - 105, RIGHT, PAGE_H - 105)

    # Datos de la persona o empresa y fecha de emisión.
    top = PAGE_H - 132
    label_w = 92
    fields = [("Cliente", "Nombre de la persona o empresa"), ("Fecha", "[dd/mm/aaaa]")]
    for i, (label, value) in enumerate(fields):
        y = top - i * 26
        pdf.setFont("DejaVu-Bold", 9)
        pdf.setFillColor(NAVY)
        pdf.drawString(LEFT, y, label)
        pdf.setFont("DejaVu", 9)
        pdf.setFillColor(INK)
        pdf.drawString(LEFT + label_w, y, value)

    intro_top = top - 76
    intro_bottom = draw_paragraph(
        pdf,
        "Por medio de la presente acercamos nuestra propuesta para el servicio de transporte solicitado. "
        "El itinerario, la unidad y las condiciones se detallan a continuación.",
        LEFT + label_w, intro_top, WIDTH - label_w, 10, INK, "DejaVu", 14,
    )

    # Datos principales del servicio en una banda clara.
    section_top = intro_bottom - 25
    pdf.setFont("DejaVu-Bold", 9)
    pdf.setFillColor(RED)
    pdf.drawString(LEFT, section_top, "DETALLE DEL SERVICIO")
    pdf.setStrokeColor(LINE)
    pdf.setLineWidth(0.8)
    pdf.line(LEFT, section_top - 8, RIGHT, section_top - 8)

    details = [
        [paragraph("<b>TIPO DE SERVICIO</b>", 7, MUTED, "DejaVu-Bold"), paragraph("<b>FECHA Y HORARIO</b>", 7, MUTED, "DejaVu-Bold")],
        [paragraph("Traslado turístico / corporativo", 9, INK), paragraph("[Fecha] · [hora de salida] a [hora de regreso]", 9, INK)],
        [paragraph("<b>ORIGEN</b>", 7, MUTED, "DejaVu-Bold"), paragraph("<b>DESTINO</b>", 7, MUTED, "DejaVu-Bold")],
        [paragraph("[Dirección o localidad de origen]", 9, INK), paragraph("[Dirección o localidad de destino]", 9, INK)],
        [paragraph("<b>MODALIDAD</b>", 7, MUTED, "DejaVu-Bold"), paragraph("<b>PASAJEROS</b>", 7, MUTED, "DejaVu-Bold")],
        [paragraph("[Ida / ida y vuelta / a disposición]", 9, INK), paragraph("[Cantidad]", 9, INK)],
    ]
    detail_table = Table(details, colWidths=[WIDTH * 0.52, WIDTH * 0.48], rowHeights=[20, 26, 20, 26, 20, 26])
    detail_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), PALE),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 12),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
        ("LINEBELOW", (0, 0), (-1, -1), 0.4, colors.white),
    ]))
    _, table_h = detail_table.wrapOn(pdf, WIDTH, PAGE_H)
    detail_table.drawOn(pdf, LEFT, section_top - 19 - table_h)

    # Descripción, importe y total.
    table_top = section_top - 19 - table_h - 25
    pdf.setFont("DejaVu-Bold", 9)
    pdf.setFillColor(NAVY)
    pdf.drawString(LEFT, table_top, "Descripción")
    pdf.drawRightString(RIGHT, table_top, "Importe")
    pdf.setStrokeColor(LINE)
    pdf.line(LEFT, table_top - 9, RIGHT, table_top - 9)
    row_top = table_top - 31
    row_bottom = draw_paragraph(
        pdf,
        "Servicio de transporte con unidad acorde a la cantidad de pasajeros.<br/>"
        "Recorrido y horarios según el detalle anterior. Unidad solicitada: [tipo de unidad].",
        LEFT, row_top, WIDTH - 135, 9.2, INK, "DejaVu", 13,
    )
    pdf.setFont("DejaVu-Bold", 11)
    pdf.setFillColor(NAVY)
    pdf.drawRightString(RIGHT, row_top - 11, "$ [importe]")
    pdf.setStrokeColor(LINE)
    pdf.line(LEFT, row_bottom - 14, RIGHT, row_bottom - 14)

    total_top = row_bottom - 31
    pdf.setStrokeColor(RED)
    pdf.setLineWidth(1.4)
    pdf.line(LEFT, total_top - 6, RIGHT, total_top - 6)
    pdf.setFont("DejaVu-Bold", 9)
    pdf.setFillColor(RED)
    pdf.drawString(LEFT, total_top - 27, "TOTAL")
    pdf.setFont("DejaVu-Bold", 15)
    pdf.setFillColor(NAVY)
    pdf.drawRightString(RIGHT, total_top - 30, "ARS  [importe]")
    pdf.setStrokeColor(LINE)
    pdf.setLineWidth(0.7)
    pdf.line(LEFT, total_top - 41, RIGHT, total_top - 41)

    conditions_top = total_top - 69
    pdf.setFont("DejaVu-Bold", 9)
    pdf.setFillColor(RED)
    pdf.drawString(LEFT, conditions_top, "CONDICIONES COMERCIALES")
    draw_paragraph(
        pdf,
        "Vigencia: [indicar fecha].<br/>Forma de pago: [completar].<br/>"
        "Otras condiciones: [completar según la propuesta].",
        LEFT, conditions_top - 14, WIDTH, 8.6, INK, "DejaVu", 13,
    )

    # Cierre visual y aclaración de que los campos son de demostración.
    pdf.setStrokeColor(LINE)
    pdf.line(LEFT, 67, RIGHT, 67)
    pdf.setFont("DejaVu-Bold", 8)
    pdf.setFillColor(NAVY)
    pdf.drawString(LEFT, 50, "Turismo El Puente S. A.")
    pdf.setFont("DejaVu", 7.2)
    pdf.setFillColor(MUTED)
    pdf.drawString(LEFT, 37, "Transporte turístico, corporativo y receptivo")
    pdf.setFont("DejaVu", 7.2)
    pdf.drawRightString(RIGHT, 37, "Ejemplo visual · completar datos antes de enviar")
    pdf.save()
    print(OUTPUT)


if __name__ == "__main__":
    main()
