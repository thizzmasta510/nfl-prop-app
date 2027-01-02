"""Train on 2023-2025, predict every 2026 start: writes K26.pkl and B26.pkl for the price tests.  python3 holdout_2026.py RETRO_DIR OUT_DIR"""
import sys, pandas as pd, core
K, B = core.features(core.retrosheet(sys.argv[1], range(2022, 2027))); t = lambda d: d[d.y.between(2023, 2025)]; k, b = K[(K.y == 2026) & (K.BF > 0)], B[(B.y == 2026) & (B.PA > 0)]
pd.concat([k, core.predict_k(core.fit_k(t(K)), k)], axis=1).to_pickle(sys.argv[2] + "/K26.pkl"); pd.concat([b, core.predict_b(core.fit_b(t(B)), b)], axis=1).to_pickle(sys.argv[2] + "/B26.pkl")
