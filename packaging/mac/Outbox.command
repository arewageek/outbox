#!/bin/sh
clear
exec "$(dirname "$0")/../MacOS/outbox" --keep-open
