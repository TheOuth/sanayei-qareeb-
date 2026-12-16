# يولّد js/trades.js: قائمة المهن (محتوى القوالب) من جدول gen_data.py مع أيقونات المكتبة الجديدة
import json, os, re
base = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(base, 'gen_data.py'), encoding='utf-8').read()
ns = {}
exec(src[:src.index("LAY = ['glass'")].replace('import json, os', ''), ns)
M = {'wrench':'wrench','hammer':'hammer','hammer-and-wrench':'toolbox','droplet':'drop','electric-plug':'plug','high-voltage':'bolt','light-bulb':'bulb','snowflake':'snow','sun':'sun','battery':'battery','gear':'gear','nut-and-bolt':'gear','screwdriver':'wrench','plunger':'pipe','toilet':'toilet','shower':'shower','bathtub':'shower','bucket':'bucket','soap':'drop','sponge':'broom','broom':'broom','brick':'brick','ladder':'ladder','carpentry-saw':'saw','wood':'saw','paintbrush':'roller','artist-palette':'palette','pick':'hammer','oil-drum':'tank','fuel-pump':'fuel','automobile':'car','taxi':'car','motorcycle':'moto','wheel':'tire','delivery-truck':'truck','package':'box','couch-and-lamp':'sofa','door':'door','window':'window','key':'key','locked':'shield','house':'house','bank':'bank','money-bag':'coin','chart-increasing':'chart','clipboard':'doc','memo':'doc','books':'book','open-book':'book','graduation-cap':'cap','camera':'camera','printer':'printer','laptop':'laptop','desktop-computer':'laptop','mobile-phone':'phone','television':'tv','radio':'tv','satellite':'dish','satellite-antenna':'dish','world-map':'pin','round-pushpin':'pin','compass':'compass','magnifying-glass-tilted-left':'search','megaphone':'mega','star':'star','trophy':'trophy','crown':'crown','gem-stone':'star','sparkles':'spark','rocket':'rocket','check-mark-button':'check','handshake':'users','seedling':'plant','potted-plant':'plant','bug':'bug','candle':'candle','wrapped-gift':'gift','razor':'razor','scissors':'scissors','lipstick':'lip','thread':'thread','sewing-needle':'thread','fire-extinguisher':'ext','alarm-clock':'clock','toolbox':'toolbox','check-mark-button':'check'}
def brand(t):
    return re.sub(r'(?<![ء-ي])(و?)قريب(?![ء-ي])', lambda m: m.group(1) + 'زول قريب', t)
out = []
for (n, noun, ic, s1, s2, h, sub, chips, gh) in ns['R']:
    out.append(dict(n=n, p=noun, ic=M[ic], ic2=M[s1], ic3=M[s2], h=brand(h), s=brand(sub), t=[x for x in chips if x != 'قريب'][:3], g=gh))
js = '/* مهن ستوديو زول قريب (مولَّدة بـ tools/gen_trades.py) */\nSQS.TRADES=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(os.path.join(os.path.dirname(base), 'js', 'trades.js'), 'w', encoding='utf-8').write(js)
print(len(out), len(js))
