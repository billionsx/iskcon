#!/usr/bin/env python3
"""Synthetic metadata-only tests, no real book required."""
import unittest
from shikshamrita_structure_audit import resolve_toc, analyze

class ResolveTests(unittest.TestCase):
    def test_unique(self):
        e,r,u=resolve_toc({1:("A",7),2:("B",8)},["A","[p.8]","B"],1,7)
        self.assertEqual(e,{1:1,2:3});self.assertEqual(r,{});self.assertEqual(u,[])
    def test_adjacent_duplicate(self):
        e,r,u=resolve_toc({1:("A",7),2:("A",7),3:("B",8)},["A","A","[p.8]","B"],1,7)
        self.assertEqual(e,{1:1,2:2,3:4});self.assertEqual(r[1]["mode"],"ordered_identical_adjacent");self.assertEqual(u,[])
    def test_split(self):
        e,r,u=resolve_toc({1:("A B",7),2:("C",7)},["A","B","C"],1,7)
        self.assertEqual(e,{1:1,2:3});self.assertEqual(r[1],{"first_line":1,"last_line":2,"mode":"exact_two_line_join"});self.assertEqual(u,[])
    def test_split_cannot_cross_page_or_blank(self):
        for lines in (["A","[p.8]","B"],["A","","B"]):
            e,r,u=resolve_toc({1:("A B",7)},lines,1,7)
            self.assertEqual(e,{});self.assertEqual(len(u),1)
    def test_duplicate_nonadjacent_refused(self):
        e,r,u=resolve_toc({1:("A",7),2:("A",7)},["A","unrelated","A"],1,7)
        self.assertEqual(e,{});self.assertEqual(len(u),2)
    def test_duplicate_counts_refused(self):
        e,r,u=resolve_toc({1:("A",7),2:("A",7)},["A","A","A"],1,7)
        self.assertEqual(e,{});self.assertEqual(len(u),2)
    def test_ambiguous_split_refused(self):
        e,r,u=resolve_toc({1:("A B",7)},["A","B","A","B"],1,7)
        self.assertEqual(e,{});self.assertEqual(len(u),1)
    def test_order_refused(self):
        with self.assertRaises(ValueError):resolve_toc({1:("A",7),2:("B",7)},["B","A"],1,7)
    def test_unknown_source_refused(self):
        with self.assertRaises(ValueError):analyze(b"synthetic fixture")
if __name__=="__main__":unittest.main()
