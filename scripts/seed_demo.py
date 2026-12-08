#!/usr/bin/env python3
"""Fill FireWatch with demo accounts, reports (with generated images), comments, votes and authority updates.

Usage (stack must be running):   ./scripts/seed_demo.sh
Safe to re-run: existing accounts are reused; reports are skipped if the demo ones already exist.
Standard library only. Demo accounts have no email address on purpose, so no real emails are sent. All demo accounts use the password:  Firewatch123!
"""
import json, math, os, random, struct, subprocess, sys, urllib.request, urllib.error, uuid, zlib

BASE = os.getenv("FIREWATCH_API", "http://localhost:18080/api")
PASSWORD = "Firewatch123!"
random.seed(7)

USERS = [  # username, first, last, role
    ("amine_b", "Amine", "Boudjema", "user"), ("lydia_k", "Lydia", "Kaci", "user"),
    ("yacine_t", "Yacine", "Taleb", "user"), ("sara_m", "Sara", "Mansouri", "user"),
    ("karim_h", "Karim", "Haddad", "user"), ("nadia_z", "Nadia", "Zerrouki", "user"),
    ("officer_samir", "Samir", "Belkacem", "officer"), ("officer_leila", "Leila", "Aouici", "officer"),
    ("admin_demo", "Demo", "Admin", "admin"),
]

CENTER = (36.7405, 3.1159)  # your saved alert location; every report is placed within ~9 km of it


def at(east_km, north_km):
    """Lat/lon that is east_km / north_km away from CENTER."""
    lat = CENTER[0] + north_km / 111.0
    lon = CENTER[1] + east_km / (111.0 * math.cos(math.radians(CENTER[0])))
    return round(lat, 5), round(lon, 5)


# title, description, category, location_text, (east_km, north_km), author, severity, image style
REPORTS = [
    ("Thick smoke rising from the wooded hillside", "Large column of grey smoke above the trees behind the housing blocks. It is drifting east with the wind. No fire trucks visible yet.", "forest_fire", "Wooded slope near El Harrach", (2.4, -2.1), "amine_b", "high", "fire"),
    ("Small brush fire next to the ring road", "Dry grass is burning on the roadside, about 20 metres long. Drivers are slowing down because of the smoke.", "forest_fire", "Ring road, Hussein Dey side", (-1.8, 0.6), "lydia_k", "moderate", "fire"),
    ("Smell of burning and haze over the neighbourhood", "Strong smell of smoke since the morning and the sky is orange-grey. Cannot see the source.", "smoke", "Kouba", (-4.6, -0.9), "yacine_t", "moderate", "smoke"),
    ("Workers burning garden waste, looks controlled", "Group of workers burning cut branches with a water tanker nearby. Reporting so nobody panics.", "controlled_burn", "Vacant lot near Oued Smar", (3.9, -4.3), "sara_m", "low", "field"),
    ("Flames on the embankment behind the school", "Flames visible on the dry embankment behind the school, wind is strong. Neighbours are using hoses.", "forest_fire", "Bab Ezzouar", (6.1, -1.4), "karim_h", "critical", "fire"),
    ("Campfire left burning in the park", "Found an unattended fire still glowing in the park, put it out with water and soil. Please remind visitors.", "other", "Park near Les Eucalyptus", (5.2, -6.8), "nadia_z", "low", "field"),
    ("Smoke over the wasteland by the river", "Light smoke from the wasteland along the river. Could grow if the wind picks up.", "smoke", "Oued El Harrach banks", (1.1, -3.3), "lydia_k", "moderate", "smoke"),
    ("Fire near power lines at the edge of town", "Fire is burning under the power lines. Sparks are visible. Please send help.", "forest_fire", "Baraki outskirts", (-0.7, -7.9), "amine_b", "high", "fire"),
    ("Rubbish fire spreading toward the trees", "Someone burned rubbish and it is now catching the undergrowth behind the houses.", "forest_fire", "Bordj El Kiffan", (8.2, 1.7), "yacine_t", "moderate", "fire"),
    ("White smoke from the valley, possibly a chimney", "White smoke from the valley. Might just be a chimney or a barbecue, but I wanted to be safe.", "smoke", "Dar El Beida", (7.3, -3.6), "sara_m", "low", "smoke"),
    ("Burning tyres on the vacant plot", "Black smoke from burning tyres on a vacant plot next to the workshops. Smell is very strong.", "other", "Industrial zone, El Harrach", (3.2, -1.2), "karim_h", "high", "smoke"),
    ("Grass fire along the railway line", "Fire running along the railway embankment, about 50 metres so far. Trains seem to be slowing down.", "forest_fire", "Railway near Hussein Dey", (-2.9, 1.1), "nadia_z", "moderate", "fire"),
]
REPORTS = [(t, d, c, loc, *at(*off), a, sev, k) for (t, d, c, loc, off, a, sev, k) in REPORTS]

COMMENTS = [
    "Thanks for reporting, stay safe and keep your distance.", "I can see the same smoke from my house.",
    "Fire trucks just passed by heading that direction.", "The wind is turning, be careful on the coastal side.",
    "Is anyone near there who can confirm?", "Called the emergency number as well.",
    "Smoke is getting thicker here, visibility is dropping.", "Looks smaller than earlier, I think it is getting under control.",
    "Please avoid the road for now, firefighters need the space.", "Good report, the location details helped a lot.",
    "Helicopter is flying over now.", "False alarm on my side, it was just burning leaves. Sorry!",
]

# index -> (status, severity, containment %, update text)
AUTHORITY = {
    0: ("being_handled", "high", 35, "Two fire units are on site. Residents within 1 km should stay indoors with windows closed."),
    1: ("contained", "moderate", 90, "Roadside fire extinguished. Traffic back to normal; a unit remains to monitor hot spots."),
    4: ("being_handled", "critical", 20, "Priority incident. Evacuation of nearby homes is in progress. Avoid the area."),
    3: ("resolved", "low", 100, "Confirmed as a supervised agricultural burn. No action needed."),
    9: ("false_report", "low", None, "Checked on site: domestic chimney smoke. Thank you for staying alert."),
    10: ("being_handled", "high", 15, "Fire brigade and environmental police notified. Keep windows closed and avoid the area."),
    7: ("under_review", "high", None, "Utility company contacted. A team is being dispatched to the ridge."),
}


def call(method, path, token=None, body=None, multipart=None):
    headers = {}
    data = None
    if token:
        headers["Authorization"] = f"Token {token}"
    if multipart is not None:
        boundary = uuid.uuid4().hex
        parts = []
        for k, v in multipart["fields"].items():
            parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
        for name, (fname, ctype, content) in multipart["files"]:
            parts.append((f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"; filename="{fname}"\r\n'
                          f'Content-Type: {ctype}\r\n\r\n').encode() + content + b"\r\n")
        parts.append(f"--{boundary}--\r\n".encode())
        data = b"".join(parts)
        headers["Content-Type"] = f"multipart/form-data; boundary={boundary}"
    elif body is not None:
        data = json.dumps(body).encode()
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(BASE + path, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            text = r.read().decode()
            return json.loads(text) if text else None
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"{method} {path} -> {e.code}: {e.read().decode()[:300]}")


def png(w, h, kind):
    """Generate a simple gradient 'photo' PNG (sky + hills, glow/smoke) with no external libraries."""
    palettes = {
        "fire": ((70, 30, 25), (255, 120, 40), (25, 18, 15)),
        "smoke": ((120, 125, 130), (200, 195, 185), (45, 60, 45)),
        "field": ((110, 170, 220), (235, 225, 190), (70, 110, 60)),
    }
    top, horizon, ground = palettes[kind]
    rows = []
    cut = int(h * 0.62)
    for y in range(h):
        row = bytearray([0])
        for x in range(w):
            if y < cut:
                t = y / cut
                c = [top[i] + (horizon[i] - top[i]) * t for i in range(3)]
            else:
                hill = 0.5 + 0.5 * __import__("math").sin(x / 38.0 + y / 55.0)
                c = [ground[i] * (0.7 + 0.5 * hill) for i in range(3)]
            n = random.randint(-6, 6)
            row += bytes(max(0, min(255, int(v) + n)) for v in c)
        rows.append(bytes(row))
    raw = zlib.compress(b"".join(rows), 6)
    def chunk(t, d):
        c = struct.pack(">I", len(d)) + t + d
        return c + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", raw) + chunk(b"IEND", b""))


def get_token(username, first, last):
    try:
        res = call("POST", "/auth/register/", body={"username": username, "email": "", "password": PASSWORD})
        token = res["token"]
        print(f"  created {username}")
    except RuntimeError:
        token = call("POST", "/auth/login/", body={"username": username, "password": PASSWORD})["token"]
        print(f"  exists  {username}")
    call("PATCH", "/auth/settings/", token=token, body={"first_name": first, "last_name": last})
    return token


def promote(username, role):
    code = f"from core.models import User; User.objects.filter(username='{username}').update(role='{role}')"
    code += "; u=User.objects.get(username='%s'); u.is_staff=%s; u.is_superuser=%s; u.save()" % (username, role == "admin", role == "admin")
    subprocess.run(["docker", "compose", "exec", "-T", "auth-service", "python", "manage.py", "shell", "-c", code], check=True,
                   cwd=os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))


def main():
    print("Creating accounts…")
    tokens = {u: get_token(u, f, l) for u, f, l, _ in USERS}
    for u, _, _, role in USERS:
        if role != "user":
            promote(u, role)
    # Remove reports from any earlier seed run so the new locations replace the old ones.
    demo_ids = {call("GET", "/auth/settings/", token=t)["id"] for t in tokens.values()}
    for r in call("GET", "/reports/", token=tokens["officer_samir"]):
        if r.get("author_id") in demo_ids:
            call("DELETE", f"/reports/{r['id']}/", token=tokens["officer_samir"])
            print(f"  removed old demo report {r['id']}")
    existing = set()
    print("Creating reports…")
    ids = []
    for i, (title, desc, cat, loc, lat, lon, author, sev, kind) in enumerate(REPORTS):
        if title in existing:
            ids.append(next(r["id"] for r in call("GET", "/reports/", token=tokens[author]) if r["title"] == title))
            print(f"  skip (exists) {title}")
            continue
        files = [("media_files", (f"photo_{i}.png", "image/png", png(480, 300, kind)))]
        r = call("POST", "/reports/", token=tokens[author], multipart={
            "fields": {"title": title, "description": desc, "category": cat, "location_text": loc, "latitude": lat, "longitude": lon},
            "files": files})
        ids.append(r["id"])
        print(f"  + {title}")
        commenters = random.sample([u for u, *_ in USERS if u != author and not u.startswith("admin")], k=random.randint(1, 4))
        for c in commenters:
            call("POST", f"/reports/{r['id']}/comments/", token=tokens[c], body={"body": random.choice(COMMENTS)})
        for u, *_ in USERS:
            if u != author and random.random() < 0.65:
                call("POST", f"/reports/{r['id']}/vote/", token=tokens[u], body={"value": 1 if random.random() < 0.85 else -1})
    print("Authority updates…")
    for idx, (status, sev, prog, text) in AUTHORITY.items():
        officer = tokens["officer_samir" if idx % 2 == 0 else "officer_leila"]
        payload = {"status": status, "severity": sev, "authority_update": text, "is_official": True,
                   "incident_reference": f"FW-2026-{100 + idx}"}
        if prog is not None:
            payload["containment_progress"] = prog
        call("PATCH", f"/authority/reports/{ids[idx]}/", token=officer, body=payload)
        call("POST", f"/authority/reports/{ids[idx]}/notes/", token=officer, body={"body": text})
        print(f"  updated report {ids[idx]} -> {status}")
    print("\nDone. Log in with any demo account, password: " + PASSWORD)
    print("  users:      " + ", ".join(u for u, _, _, r in USERS if r == "user"))
    print("  officers:   officer_samir, officer_leila")
    print("  admin:      admin_demo")


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        sys.exit(f"Seeding failed: {e}")
