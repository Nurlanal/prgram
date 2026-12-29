#!/bin/bash
# make.sh <glb qovluğu nümunəsi: zaz.glb rust.glb vw.glb> <iş> <şrift> <meshopt>
set -e;cd "$(dirname "$0")/../..";G=$1;W=$2;F=$3;L=$4
one(){ mkdir -p $4;python3 -I tools/cars/prep.py $1 $G/$1.glb $W/$1 $4 $F;T="$3" node tools/cars/pack.mjs $W/$1 $L $4/$1.json; }
one zaz x '{"body__body":[5200,3300],"body__rubber":[900,420],"glass__glass":[900,400],"body__interior":[2200,600],"body__number":[100,20],"body__wheels":[2600,1200],"body__chrome":[100,0],"body__lights":[300,150],"load__body":[400,300],"load__chest":[500,250],"load__wheels":[1200,600]}' assets/models &
one rust x '{"*":[9999,1900]}' assets/private &
one vw x '{"body__carosserieLOW.1":[5500,2200],"body__interieur":[2600,350],"body__reflet":[1500,200],"body__gyro":[700,150],"body__roue":[2400,900],"body__pars-chocs":[1500,300],"body__dessous":[400,100],"body__phare_ar":[250,60],"body__Mat.2":[300,0],"body__vitre_contour":[300,100],"body__logo_VW":[200,0],"body__interieur_gyro":[100,0],"glass__trans":[200,40],"glass__vitres.1":[1000,250]}' assets/private &
wait
