# يجمع ملفات المصدر في index.html واحد:  python3 src/build.py
import os
S = os.path.dirname(os.path.abspath(__file__))
rd = lambda f: open(os.path.join(S, f), encoding='utf8').read()
js = '\n'.join(rd(f) for f in ['1_tools.js', '1b_photo.js', '2_cars.js', '2b_qatar.js', '2c_places.js', '3_world.js', '4_game.js', '5_ui.js'])
open(os.path.join(S, '..', 'index.html'), 'w', encoding='utf8').write(rd('shell.html').replace('/*CODE*/', js))
