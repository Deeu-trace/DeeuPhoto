// The keys are stable homepage record IDs. Reordering the map never moves a selection.
  const footprintCities=[
    // Persistent key, Chinese name, caption, longitude, latitude, label x/y, album, optional specific print
    [101,'福州','Fuzhou',119.2965,26.0745,383,512,'first-frames'],
    [102,'南平','Nanping',118.1785,26.6356,129,466],
    [103,'厦门','Xiamen',118.0894,24.4798,196,647,'breeze'],
    [104,'深圳','Shenzhen',114.0579,22.5431,74,531,'silver'],
    [105,'杭州','Hangzhou',120.1551,30.2741,187,390,'lakes-and-peaks'],
    [106,'上海','Shanghai',121.4737,31.2304,432,339],
    [107,'沧州','Cangzhou',116.857,38.304,128,187,'ease'],
    [108,'天津','Tianjin',117.1901,39.1252,350,54,'tianjin-days'],
    [109,'北京','Beijing',116.4074,39.9042,141,78,'red-walls'],
    [110,'大阪','Osaka',135.5023,34.6937,595,408,'daydream',27],
    [111,'京都','Kyoto',135.7681,35.0116,582,178,'summer',114],
    [112,'奈良','Nara',135.8398,34.681,720,374,'leaves',73],
    [113,'桑名','Kuwana',136.6836,35.0617,697,128],
    [114,'镰仓','Kamakura',139.5503,35.3089,850,328,'summer',100],
    [115,'东京','Tokyo',139.6917,35.6895,882,163,'nightfall',44]
  ].map(([key,name,en,lon,lat,lx,ly,slug,pick])=>{
    // Equidistant conic, standard parallel 32° N, meridian 127° E.
    const rad=Math.PI/180, base=1/(rad*Math.tan(32*rad));
    const a=(lon-127)*rad*Math.sin(32*rad),r=30*(base+32-lat);
    return {key,name,en,lon,lat,lx,ly,slug,pick,x:480+r*Math.sin(a),y:350-30*base+r*Math.cos(a)};
  });

function cityMatch(city,album){
  return [album.zh,album.place].some(value=>value?.trim().split(/[、,，/\s]+/).some(
    part=>part===city.name||part===city.name+'市'||part.toLowerCase()===city.en.toLowerCase()
  ));
}
