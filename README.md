Personal website for Muhammad Anser Sohaib: https://anser2.github.io

Plain HTML, CSS and JavaScript, with no build step. To see it on your computer, run `python3 -m http.server` in this folder and open http://localhost:8000.

## Changing things

- **Text:** `index.html` and `extras.html`. The internship line is under "Next" in `index.html`.
- **Photo:** replace `img/anser.jpg` with any square picture.
- **Global Resources logo:** the letters GR near the end of `index.html` hold its place.
- **Colors and layout:** `css/site.css`, with the colors at the top.

## Extras

`python3 tools/add_capture.py FILE --name "Caption"` adds a photo, GIF or short video. It makes small copies without location, date, device name or sound, and lists them in `captures/list.json`. Run it with `--help` for the rest. Don't put original files in this repository, because everything in it is public.

## Credits

Fonts are Fraunces and IBM Plex Mono, both under the SIL Open Font License (see `fonts/`). The site was originally forked from [Jon Barron's template](https://jonbarron.info/), and some of its old files are still here.
