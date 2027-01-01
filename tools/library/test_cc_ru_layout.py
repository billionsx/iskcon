"""Искусственный текст: контроль совпадения и отказ до передачи в читалку."""
import hashlib
import unittest
from unittest.mock import patch

from cc_ru_layout import purport_blocks, title_ru


class Layout(unittest.TestCase):
    def test_title(self):
        for value in ['{"ru":"Тест","en":"Test"}', {"ru":"Тест"}, "Тест"]:
            self.assertEqual(title_ru(value, "x"), "Тест")
        for value in ['{"en":"Test"}', " ", "{", None, "[]", '{"ru":"{}"}']:
            with self.assertRaises(ValueError):
                title_ru(value, "x")

    def test_lines(self):
        self.assertEqual(purport_blocks("x", "A\r\nB\n\n<C>"),
                         [["p","A",1], ["p","B",1], ["p","&lt;C&gt;",1]])

    def test_boundaries(self):
        digest = hashlib.sha256("A:B&C.D".encode()).hexdigest()
        with patch.dict("cc_ru_layout.LAYOUT", {"x": (digest, [("p",[2]), ("v",[2,2]), ("i",[1])])}):
            for text in ["A:B&C.D", "A:\nB&\nC.\nD"]:
                self.assertEqual(purport_blocks("x", text),
                                 [["p","A:",1], ["v","B&amp;<br>C.",1], ["i","D",1]])
            with self.assertRaises(ValueError):
                purport_blocks("x", "A:B&C.E")


if __name__ == "__main__":
    unittest.main()
