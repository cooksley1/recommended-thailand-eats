#!/usr/bin/env python3
"""Rebuild places/*.json from Foursquare Open Source Places.

Apache License 2.0. See places/NOTICE.txt. Release 2025-02-06 via
the Fused copy on Source Cooperative (spatially partitioned parquet
on public S3). Newer Foursquare releases need a free Places Portal
account or gated Hugging Face access, so refreshing past 2025-02-06
needs that account first.

Usage: pip install duckdb, then run from the repo root. The scan of
81 parquet files takes a few minutes. Filter: Thailand dining and
drinking, not marked closed, refreshed since 2022, Latin-script
name, within 60km of the 12 listed cities. 90,421 places on
30 Dec 2026. Shards are by first letter of the first and longest
significant name words, so a search downloads one or two files.
"""
import collections
import json
import re
import sys

import duckdb

RELEASE = "2025-02-06"
SRC = (f"s3://us-west-2.opendata.source.coop/fused/fsq-os-places/"
       f"{RELEASE}/places/*.parquet")
CITIES = [(13.7563, 100.5018), (18.7883, 98.9853), (7.8804, 98.3923),
          (9.512, 100.0136), (8.0863, 98.9063), (14.3692, 100.5877),
          (12.9236, 100.8825), (12.5684, 99.9577), (8.6426, 98.2469),
          (16.4322, 102.8236), (17.4138, 102.7872), (14.9799, 102.0978)]
GENERIC = {"restaurant", "cafe", "coffee", "bakery", "bar", "pub",
           "kitchen", "eatery", "bistro", "grill", "house", "the",
           "and", "by", "at", "in", "thailand", "bangkok", "bkk",
           "branch", "shop", "store"}


def tokens(name):
    toks = re.findall(r"[a-z0-9]+", name.lower())
    sig = [t for t in toks if t not in GENERIC and len(t) >= 2]
    return sig or toks


def main():
    con = duckdb.connect()
    con.execute("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2';")
    cond = " OR ".join(
        f"(111.32*sqrt(pow(latitude-{la},2)+"
        f"pow((longitude-{lo})*cos(radians({la})),2))<=60)"
        for la, lo in CITIES)
    rows = con.execute(f"""
        SELECT name, round(latitude,5), round(longitude,5),
         coalesce(address,''), coalesce(locality,''), coalesce(tel,''),
         coalesce(website,''), coalesce(instagram,''),
         fsq_category_labels[-1], coalesce(date_refreshed,'')
        FROM (SELECT *, row_number() OVER (
                PARTITION BY lower(name), round(latitude,4),
                round(longitude,4) ORDER BY date_refreshed DESC) rn
              FROM read_parquet('{SRC}')
              WHERE country='TH'
                AND array_to_string(fsq_category_labels,'|')
                    ILIKE '%Dining and Drinking%'
                AND date_closed IS NULL AND ({cond})
                AND regexp_matches(name,'[A-Za-z]')
                AND date_refreshed >= '2022-01-01')
        WHERE rn=1 ORDER BY lower(name)""").fetchall()
    shards = collections.defaultdict(list)
    for r in rows:
        row = [r[0].replace("\u2014", "-"), r[1], r[2], r[3], r[4], r[5], r[6], r[7],
               r[8].split(" > ")[-1], r[9][:7]]
        toks = tokens(r[0])
        keys = {toks[0][0]}
        longest = max(toks, key=len)
        if len(longest) >= 4:
            keys.add(longest[0])
        for k in keys:
            shards[k].append(row)
    for k in sorted(shards):
        with open(f"places/{k}.json", "w", encoding="utf8") as f:
            f.write(json.dumps(shards[k], ensure_ascii=False,
                               separators=(",", ":")))
        print(k, len(shards[k]))
    print("unique places", len(rows), "files", len(shards))
    return 0


if __name__ == "__main__":
    sys.exit(main())
