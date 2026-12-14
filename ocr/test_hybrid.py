import io, json, unittest
from unittest.mock import patch
from pathlib import Path
import hybrid as h

class Checks(unittest.TestCase):
    def setUp(self):
        self.doc = {'ocr_text':'Tab Sample 0.5 ml\nNote', 'lines':[
            {'line':1,'text':'Tab Sample 0.5 ml','low_confidence':True},
            {'line':2,'text':'Note','low_confidence':False}]}
        self.row = dict(source_lines=[1],transcription='Tab Sample 0.5 ml',dosage='0.5 ml',medicine_name='Sample')

    def parse(self):
        return h.structure({'medicines':[self.row]},self.doc)

    def test_preserve(self):
        out=self.parse()
        self.assertEqual(out['unassigned_lines'][0]['line'],2)
        self.assertEqual(out['medicines'][0]['dosage']['value'],'0.5 ml')
        self.assertFalse(out['medicines'][0]['human_verified'])

    def test_changed_number(self):
        self.row.update(transcription='Tab Sample 5 ml',dosage='5 ml')
        self.assertIsNone(self.parse()['medicines'][0]['dosage']['value'])

    def test_unknown(self):
        self.row['source_lines']=[99]
        with self.assertRaises(ValueError):
            self.parse()

    def test_mock_api(self):
        payload={'medicines':[self.row]}
        result={'candidates':[{'finishReason':'STOP','content':{'parts':[{'text':json.dumps(payload)}]}}]}
        with patch('hybrid.urlopen',return_value=io.BytesIO(json.dumps(result).encode())) as api:
            self.assertEqual(h.request_draft(h.clean_image(Path(__file__).with_name('demo.png')),self.doc['lines'],'fake'),payload)
            self.assertNotIn('fake',api.call_args.args[0].full_url)

    def test_skip(self):
        from tempfile import TemporaryDirectory
        with TemporaryDirectory() as td, patch('hybrid.mkdtemp',return_value=td), patch('hybrid.get_reader') as get, patch('hybrid.urlopen') as api, patch('builtins.input',return_value=''),patch('sys.argv',['hybrid.py',str(Path(__file__).with_name('demo.png'))]):
            get.return_value.readtext.return_value=[]
            self.assertEqual(h.run(),0)
            api.assert_not_called()
            self.assertTrue((Path(td)/'page_001.json').is_file())
