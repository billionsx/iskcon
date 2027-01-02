import unittest
from ru_quote_audit import counts, DOUBLE, layers, normalized
class Test(unittest.TestCase):
    def test_nested_russian(self):
        self.assertEqual(counts('«Внешняя «внутренняя»»'),{"«":2,"»":2})
    def test_html_and_entities(self):
        self.assertEqual(counts('<a title="hidden">&bdquo;Test&ldquo; &laquo;yes&raquo;</a>'),{"„":1,"“":1,"«":1,"»":1})
    def test_ascii_ambiguous(self):
        self.assertEqual(counts('12" и "пример"'),{'"':3})
    def test_only_visible_allowed_fields(self):
        self.assertEqual(list(layers({"translation":"„пример“","translit":"quote","source_url":"https://example.invalid/","blocks":[["p","«текст»"]],"tokens":[["stem","meaning"]]})),[("translation","„пример“"),("blocks","«текст»"),("tokens","meaning")])
    def test_ambiguous_open_close(self):
        self.assertNotIn('"',DOUBLE)
        self.assertNotIn("‘",DOUBLE)
    def test_non_text(self):
        self.assertEqual(counts('<span title="hidden"></span>'),{})
    def test_only_double_quote_change(self):
        self.assertEqual(normalized({"translation":"„пример“"}),normalized({"translation":"«пример»"}))
    def test_words_change_rejected(self):
        self.assertNotEqual(normalized({"translation":"„пример“"}),normalized({"translation":"«другой»"}))
    def test_href_and_attributes_not_normalized(self):
        self.assertNotEqual(normalized({"translation":'<a title="„">a</a>'}),normalized({"translation":'<a title="«">a</a>'}))
    def test_apostrophe_and_original_unchanged(self):
        self.assertNotEqual(normalized({"translation":"a’b"}),normalized({"translation":"a«b"}))
        self.assertNotEqual(normalized({"translit":"a“b"}),normalized({"translit":"a«b"}))
    def test_move_or_drop_quote_rejected(self):
        self.assertNotEqual(normalized({"translation":"„пример“"}),normalized({"translation":"«прим»ер"}))
        self.assertNotEqual(normalized({"translation":"„пример“"}),normalized({"translation":"пример"}))
