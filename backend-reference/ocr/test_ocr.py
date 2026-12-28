import io
import unittest
from PIL import Image, ImageDraw, ImageFont
from main import extract
class OCRTest(unittest.TestCase):
    def test_labelled_image(self):
        im=Image.new("RGB",(1200,500),"white")
        draw=ImageDraw.Draw(im)
        font=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",38)
        draw.multiline_text((30,20),"Khatian number: 101\nDag number: 11\nPlot area: 100\nOwner share: 0.5\nRecorded area: 50",fill="black",font=font,spacing=12)
        buf=io.BytesIO();im.save(buf,format="PNG")
        r=extract(buf.getvalue(),"image/png")
        self.assertEqual(r["khatian"]["value"],"101")
        p=r["plots"][0]
        self.assertEqual(p["dag"]["value"],"11")
        self.assertEqual(p["plotArea"]["value"],"100")
        self.assertEqual(p["shares"][0]["share"]["value"],"0.5")
        self.assertEqual(p["shares"][0]["recordedArea"]["value"],"50")
        self.assertTrue(p["dag"]["crop"].startswith("data:image/jpeg;base64,"))
    def test_invalid_type(self):
        with self.assertRaises(ValueError):extract(b"not an image","image/png")
if __name__=="__main__":unittest.main()
