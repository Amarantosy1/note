import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from urllib.parse import unquote

from zensical_nav.notebook import notebook_index
from zensical_nav.yaml_config import expanded_config


class ThemeTests(unittest.TestCase):
    def test_shared_manifest_is_loaded_relative_to_site_config(self):
        with TemporaryDirectory() as root:
            config = Path(root, "mkdocs.yml")
            Path(root, "docs").mkdir()
            config.write_text("nav: []\nextra:\n  theme_manifest: themes.json\n")
            themes = [["crt", "黑屏", "monitor"], ["time", "年轮", "calendar-days"]]
            Path(root, "themes.json").write_text(json.dumps(themes))
            self.assertEqual(expanded_config(config)["extra"]["notebook_themes"], themes)

    def test_selectable_themes_have_distinct_keys_and_icons(self):
        manifest = Path(__file__).parents[1] / "themes.json"
        themes = json.loads(manifest.read_text(encoding="utf-8"))
        keys = set()
        for key, name, icon in themes:
            self.assertRegex(key, r"^[a-z][a-z0-9-]*$")
            self.assertRegex(icon, r"^[a-z][a-z0-9-]*$")
            self.assertTrue(name)
            self.assertNotIn(key, keys)
            keys.add(key)
        self.assertIn("crt", keys)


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
