# переезды 1965–1977 из таблицы; без графики, чтобы счётчик дат работал при сборке
import csv,datetime as dt
F='/home/user/film/mat/routes.csv'
def rows():
    o=[]
    for r in csv.DictReader(open(F,encoding='utf-8-sig')): o.append((dt.date.fromisoformat(r['Прибытие'][:10]),float(r['Долгота']),float(r['Широта']),r['Куда'],r['Where'],r['Чем']))
    return o
R=rows();D0,D1=dt.date(1965,8,13),dt.date(1977,10,2);SPAN=(D1-D0).days
MR=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];MN=['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];ME=['January','February','March','April','May','June','July','August','September','October','November','December']
def date(go): return D0+dt.timedelta(days=int(round(min(1,max(0,go))*SPAN)))
def legs(go): d=date(go);return sum(1 for r in R[1:] if r[0]<=d)
def counter(go,D,what='date'):
    """counter=routes_data.counter(ход, длина кадра): дата справа внизу; what='legs' число переездов"""
    import kinds;f=lambda t:float(kinds.val(go,t,D))
    if what=='legs': return dict(ru=lambda t:(str(legs(f(t))),'Переездов'),en=lambda t:(str(legs(f(t))),'Journeys'))
    return dict(ru=lambda t:(str(date(f(t)).year),MN[date(f(t)).month-1]),en=lambda t:(str(date(f(t)).year),ME[date(f(t)).month-1]))
