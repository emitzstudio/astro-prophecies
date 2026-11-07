#!/bin/sh
# Hindi dub of the University tour film: keeps the picture of the English render,
# swaps in inputs/vo1_hi.mp3 (already offset by the 0.5 s lead) over the home-film music bed.
# usage: dub_tour_hi.sh english.mp4 bgm.mp3 out.mp4
D=$(dirname "$0")
ffmpeg -y -i "$1" -i "$D/inputs/vo1_hi.mp3" -i "$2" -filter_complex "[2]volume=0.16,afade=t=in:d=2,afade=t=out:st=59:d=2.4[m];[1][m]amix=inputs=2:normalize=0:duration=longest,atrim=duration=61.4,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000,alimiter=limit=0.95[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 160k -shortest "$3"
