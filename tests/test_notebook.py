from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from urllib.parse import unquote

from zensical_nav.notebook import notebook_index


class IndexTests(unittest.TestCase):
    def test_nested_nav_uses_only_visible_notes_and_encodes_urls(self):
        with TemporaryDirectory() as root:
            path = Path(root, "cs", "1-中文 #1&2.md")
            path.parent.mkdir()
            path.touch()
            nav = [{"CS": ["cs/index.md", {"课": [{"1-中文 #1&2": "cs/" + path.name}]}]},
                   "other/not-listed.md", "cs/missing.md"]
            index = notebook_index(nav, Path(root), [{"path": "cs"}])
            self.assertEqual(index["counts"], {"cs": 1})
            note, = index["notes"]
            self.assertEqual(note["title"], "中文 #1&2")
            self.assertNotIn("#", note["url"])
            self.assertEqual(unquote(note["url"]), "cs/" + path.stem + "/")
