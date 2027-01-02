#!/usr/bin/env python3
"""Neutral legacy search compiler regression; no source books or storage."""
import unicodedata
import unittest
from plain import fold, build


class PlainFoldTest(unittest.TestCase):
    def test_cyrillic_short_i(self):
        for word in ("й", "Й", "край", "Чай", "йога", "ещё"):
            self.assertEqual(fold(word), fold(unicodedata.normalize("NFD", word)))
        self.assertEqual(fold("й"), "й")
        self.assertNotEqual(fold("й"), fold("и"))
        self.assertEqual(fold("Kṛṣṇa"), "krsna")

    def test_index_does_not_change_original_block(self):
        original = unicodedata.normalize("NFD", "Чай и йога")
        _, out, _ = build("fixture", "ru", "# Neutral\n" + original + "\n", "Neutral")
        self.assertEqual(out["l/1"]["blocks"], [["p", original]])
        self.assertEqual(out["x"]["units"], ["@1"])
        self.assertEqual(out["x/0"]["чай"], [0])
        self.assertEqual(out["x/0"]["йога"], [0])
        self.assertNotIn("чаи", out["x/0"])
        self.assertNotIn("иога", out["x/0"])


if __name__ == "__main__":
    unittest.main()
