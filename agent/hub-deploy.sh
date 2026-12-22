#!/usr/bin/env bash
# Put the agent on the always-on hub: the Oracle server that also runs taskvim's hub
# (taskvim repo, sync/hub/; run its deploy.sh first). Safe to repeat; run it after changing
# agent/ or plan/.
#   agent/hub-deploy.sh           upload, (re)start; prints a Tailscale login link the first time
#   agent/hub-deploy.sh --status
# It runs headless as the user `taskvim`, listening on loopback only, and is reachable solely
# over Tailscale as `hub`: a userspace tailscaled under its own user, which a firewall rule
# keeps away from every other port of that server.
set -euo pipefail
HOST=${HOST:-ubuntu@129.159.129.114}
KEY=${KEY:-$HOME/.ssh/quran-voice}
here="$(cd "$(dirname "$0")" && pwd)"
SSH=(ssh -i "$KEY" -o ConnectTimeout=15 "$HOST")
if [ "${1:-}" = "--status" ]; then
    exec "${SSH[@]}" 'systemctl is-active taskvim-subscreen taskvim-tailscale; tailscale --socket=/run/taskvim-ts/sock serve status; curl -s localhost:8765/health'
fi
panel="$HOME/.config/hypr/panel"; [ -f "$panel/timetable.py" ] || panel="$HOME/dotfiles/hypr/.config/hypr/panel"
up=$(mktemp -d); trap 'rm -rf "$up"' EXIT
mkdir -p "$up/subscreen/agent" "$up/panel"
cp "$here/subscreen_agent.py" "$up/subscreen/agent/"
cp -r "$here/../plan" "$up/subscreen/"
cp "$panel/timetable.py" "$panel/prayer.py" "$up/panel/"
python3 -I - "$up/agent.json" <<'P'
import json, os, sys
try:
    conf = json.load(open(os.path.expanduser("~/.config/subscreen/agent.json")))
except OSError:
    conf = {}
conf = {k: conf[k] for k in ("ntfy", "ntfy_token") if k in conf}   # the same reminder topic everywhere
conf.update(kind="Hub", bind="::ffff:127.0.0.1", tailscale_socket="/run/taskvim-ts/sock", proxy_port=8768)
json.dump(conf, open(sys.argv[1], "w"), indent=2)
P
tar -C "$up" -cz . | "${SSH[@]}" 'd=$(mktemp -d); chmod 700 $d; tar -C $d -xz; echo $d' > "$up/dir"
"${SSH[@]}" D="$(cat "$up/dir")" bash -s <<'EOS'
set -euo pipefail
trap 'rm -rf "$D"' EXIT
H=/var/lib/taskvim
export DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=l
if ! command -v tailscale >/dev/null; then
    . /etc/os-release
    curl -fsSL "https://pkgs.tailscale.com/stable/ubuntu/$VERSION_CODENAME.noarmor.gpg" | sudo tee /usr/share/keyrings/tailscale-archive-keyring.gpg >/dev/null
    curl -fsSL "https://pkgs.tailscale.com/stable/ubuntu/$VERSION_CODENAME.tailscale-keyring.list" | sudo tee /etc/apt/sources.list.d/tailscale.list >/dev/null
    sudo ln -sf /dev/null /etc/systemd/system/tailscaled.service   # never the root one: ours is taskvim-tailscale
    sudo apt-get update -qq -o Dir::Etc::sourcelist=sources.list.d/tailscale.list -o Dir::Etc::sourceparts=- -o APT::Get::List-Cleanup=0
    sudo apt-get install -y -qq tailscale >/dev/null
fi
id taskvim-ts >/dev/null 2>&1 || sudo useradd --system --home-dir /var/lib/taskvim-ts --shell /usr/sbin/nologin taskvim-ts
sudo rm -rf $H/subscreen
sudo mkdir -p $H/.config/subscreen $H/.config/hypr/panel $H/.cache
sudo cp -r "$D/subscreen" $H/
sudo cp "$D"/panel/*.py $H/.config/hypr/panel/
sudo install -m 600 "$D/agent.json" $H/.config/subscreen/agent.json
sudo chown -R taskvim:taskvim $H/subscreen $H/.config $H/.cache
sudo tee /usr/local/sbin/taskvim-ts-fence >/dev/null <<'F'
#!/bin/sh
# A userspace tailscaled hands any port a tailnet device asks for to localhost.
# Let it reach only the subscreen agent (and DNS).
for t in iptables ip6tables; do
    $t -N TASKVIM_TS 2>/dev/null || $t -F TASKVIM_TS
    $t -A TASKVIM_TS -m conntrack --ctstate ESTABLISHED,RELATED -j RETURN
    $t -A TASKVIM_TS -p tcp -m multiport --dports 8765,8768 -j RETURN
    $t -A TASKVIM_TS -p udp --dport 53 -j RETURN
    $t -A TASKVIM_TS -p tcp --dport 53 -j RETURN
    $t -A TASKVIM_TS -j REJECT
    $t -C OUTPUT -o lo -m owner --uid-owner taskvim-ts -j TASKVIM_TS 2>/dev/null || $t -I OUTPUT -o lo -m owner --uid-owner taskvim-ts -j TASKVIM_TS
done
F
sudo chmod 755 /usr/local/sbin/taskvim-ts-fence
sudo tee /etc/systemd/system/taskvim-tailscale.service >/dev/null <<U
[Unit]
Description=taskvim hub: private Tailscale node "hub" for subscreen
After=network-online.target
Wants=network-online.target
StartLimitIntervalSec=0
[Service]
User=taskvim-ts
Slice=taskvim.slice
StateDirectory=taskvim-ts
StateDirectoryMode=0700
RuntimeDirectory=taskvim-ts
ExecStartPre=+/usr/local/sbin/taskvim-ts-fence
ExecStart=/usr/sbin/tailscaled --tun=userspace-networking --statedir=/var/lib/taskvim-ts --socket=/run/taskvim-ts/sock --port=0
Restart=always
RestartSec=5
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
[Install]
WantedBy=multi-user.target
U
sudo tee /etc/systemd/system/taskvim-subscreen.service >/dev/null <<U
[Unit]
Description=taskvim hub: subscreen agent (Plan, reminders)
After=network-online.target taskvim-tailscale.service
StartLimitIntervalSec=0
[Service]
User=taskvim
Slice=taskvim.slice
Nice=10
ExecStart=/usr/bin/python3 $H/subscreen/agent/subscreen_agent.py
Restart=always
RestartSec=5
Environment=HOME=$H TZ=Asia/Jerusalem PYTHONDONTWRITEBYTECODE=1
NoNewPrivileges=yes
ProtectSystem=strict
ReadWritePaths=$H
ProtectHome=yes
PrivateTmp=yes
[Install]
WantedBy=multi-user.target
U
sudo /usr/local/sbin/taskvim-ts-fence
sudo systemctl daemon-reload
sudo systemctl enable -q taskvim-tailscale taskvim-subscreen
sudo systemctl is-active -q taskvim-tailscale || sudo systemctl start taskvim-tailscale
sudo systemctl restart taskvim-subscreen
TS="sudo -u taskvim-ts tailscale --socket=/run/taskvim-ts/sock"
cd /; sleep 3
if [ "$($TS status --json | python3 -c 'import json,sys;print(json.load(sys.stdin)["BackendState"])')" = Running ]; then
    $TS serve --bg --https=443 http://127.0.0.1:8765 >/dev/null
    # by IP too (Android often cannot resolve the name); the agent still learns who is calling
    $TS serve --http=8765 off >/dev/null 2>&1 || true
    $TS serve --bg --tcp=8765 --proxy-protocol=1 tcp://127.0.0.1:8768 >/dev/null
    $TS serve status
else
    sudo systemd-run -q --unit=taskvim-ts-login --collect --uid=taskvim-ts tailscale --socket=/run/taskvim-ts/sock up --hostname=hub --accept-dns=false
    for i in $(seq 20); do u=$($TS status --json | python3 -c 'import json,sys;print(json.load(sys.stdin).get("AuthURL",""))'); [ -n "$u" ] && break; sleep 1; done
    echo "LOGIN: $u"; echo "Open it, then run this script again."
fi
systemctl is-active taskvim-tailscale taskvim-subscreen quran-voice caddy | paste -sd' '
EOS
