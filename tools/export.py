"""Optional offline builder. Node does not need Python at runtime."""
import csv
import json
import sys
from pathlib import Path

import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split

FEATURES = ['N','P','K','temperature','humidity','ph','rainfall']
ROOT = Path(__file__).resolve().parents[1]
with open(sys.argv[1], newline='', encoding='utf-8-sig') as file:
    rows = list(csv.DictReader(file))
x = np.array([[float(row[key]) for key in FEATURES] for row in rows])
labels = sorted({row['label'] for row in rows})
y = np.array([labels.index(row['label']) for row in rows])
train_x, test_x, train_y, test_y = train_test_split(x, y, test_size=.2, random_state=42)
model = RandomForestClassifier(n_estimators=100, random_state=42).fit(train_x, train_y)
trees = []
for estimator in model.estimators_:
    t = estimator.tree_
    nodes = []
    for j,f in enumerate(t.feature):
        if f >= 0:
            nodes.append([int(f), float(t.threshold[j]), int(t.children_left[j]), int(t.children_right[j])])
        else:
            counts = t.value[j,0]
            probs = counts / counts.sum()
            nodes.append([-1, [[int(model.classes_[i]), float(p)] for i,p in enumerate(probs) if p]])
    trees.append(nodes)
(ROOT/'server'/'forest.json').write_text(json.dumps({'labels':labels,'trees':trees},separators=(',',':')))
fixture = []
for row, p in zip(test_x, model.predict_proba(test_x)):
    top=sorted(range(len(labels)),key=lambda i:(-p[i],i))[:3]
    fixture.append({'input':dict(zip(FEATURES,row.tolist())), 'top':[[labels[i],float(p[i])] for i in top]})
(ROOT/'test'/'parity.json').write_text(json.dumps(fixture,separators=(',',':')))
print(f'Held-out accuracy: {model.score(test_x,test_y):.4f}; {len(fixture)} parity fixtures')
