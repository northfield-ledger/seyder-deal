#!/bin/sh
# Lancé par le conteneur nginx : installe la dernière version publiée du site puis la tient à jour (toutes les 5 min).
U=https://raw.githubusercontent.com/northfield-ledger/seyder-deal/main/sites/seyder-partners
pull(){
  # /pub (volume du serveur) contient la dernière version du site ; sans lui, on prend celle de GitHub
  if [ -s /pub/site.tgz ] && gzip -t /pub/site.tgz 2>/dev/null; then cp /pub/site.tgz /tmp/n.tgz || return 1
  else wget -qO /tmp/n.tgz "$U/site.tgz?t=$(date +%s)" || return 1; fi
  [ -s /tmp/n.tgz ] || return 1
  if ! cmp -s /tmp/n.tgz /tmp/c.tgz; then
    rm -rf /tmp/x && mkdir /tmp/x && tar xzf /tmp/n.tgz -C /tmp/x || return 1
    [ -f /tmp/x/html/index.html ] || return 1
    cp /tmp/x/nginx.conf /etc/nginx/conf.d/default.conf
    rm -rf /usr/share/nginx/html/* && cp -r /tmp/x/html/. /usr/share/nginx/html/
    cp /tmp/n.tgz /tmp/c.tgz
    nginx -t 2>/dev/null && (nginx -s reload 2>/dev/null || true)
    echo "site mis a jour $(date)"
  fi
}
until pull; do echo "attente du depot"; sleep 10; done
(while sleep 300; do pull; done) &
exec nginx -g 'daemon off;'
