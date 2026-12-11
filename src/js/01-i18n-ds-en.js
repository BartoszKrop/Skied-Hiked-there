// Angielskie opisy miejsc (pole ds) dla krajów głównych; klucz = id miejsca.
const DS_EN = {
  "fc76f378a2f19efc5228c60d97c895dde82ac2c5":
    "A large resort on the Swiss-Italian border with skiing beneath the Matterhorn. One of the highest ski areas in the Alps, with summer skiing on the glacier too.",
  "fa9477e20c9caa871737f7a1348b911870394799":
    "One of Switzerland's largest ski areas, covering Verbier, Nendaz, Veysonnaz, Thyon and La Tzoumaz. Lots of off-piste terrain and views of Mont Blanc.",
  "4ae9b0cba5454d6f0921bf413c33a267f1d63cca":
    "The linked resorts of Arosa and Lenzerheide in Graubünden. A big ski area with a wide choice of runs and modern lifts.",
  "7c2f2690d339d9df6f820e7c6e596a9b0ba3dce5":
    "Silvretta Arena links Austrian Ischgl with Swiss Samnaun, and the border runs right across the slopes. One of the larger ski areas in the Alps, known for wide runs and a long season.",
  "d5ff708ce6a4ab382afaeb81310e7317494b6fbb":
    "Laax in Graubünden, with the Crap Sogn Gion glacier and a strong snowboard scene, including a halfpipe. Skiing reaches about 3,000 m and the season is long.",
  "45c1ed53a5c947daeb9df201306473ac8b059788":
    "The Swiss-French side of the Portes du Soleil, one of the biggest ski areas in the Alps. The runs cross the border and you can reach it from either side.",
  "df4c0541e78ace196a344e169cb23e9464c26224":
    "Obersaxen in Graubünden, linked with Mundaun and Lumnezia. Lots of sunny runs and a calmer feel than the biggest resorts.",
  "17756f8437ab9269dabffdd3f26a4fd045a4ae74":
    "Aletsch Arena in Valais, overlooking the Aletsch Glacier, the largest in the Alps. Skiing on the terraces of Riederalp, Bettmeralp and Fiesch, reached by cable car.",
  "1d111e0379650f6a9186eaa3d21dadf973340c88":
    "The Jungfrau region with Wengen, Kleine Scheidegg and Männlichen beneath the Eiger, Mönch and Jungfrau. Some of the most scenic runs in the Alps, including the Lauberhorn course.",
  "42e7619de4170fbbc68d4be51114f7cf54fb0d30":
    "Adelboden-Lenk in the Bernese Oberland, known for its World Cup giant slalom. A family resort with good infrastructure.",
  "18fc59dac7fcada9451a1b4487a95f2285ac4930":
    "Avoriaz is on the French side of the Portes du Soleil, but part of the ski area belongs to Switzerland. A modern car-free resort with a large snowpark.",
  "403c8d67ddd348bfa3f7d02c6c21163479964926":
    "Parsenn near Davos and Klosters, with a railway up from Davos and long runs down to the valley. Known for its alpine-style runs and views from Weissfluhjoch.",
  "7764d597cda909bb1bc7fd66a07bbfa6bb8ab695":
    "Crans-Montana in Valais, a sunny terrace with views of the Pennine Alps. An elegant resort, with the Plaine Morte glacier nearby.",
  "7fda1758b582daf60bb505e31bc3b7d5e4ce009b":
    "The Anniviers valley with Zinal and Grimentz, at nearly 3,000 m. Fewer crowds than the bigger resorts and plenty of sun.",
  "f9beaf4e37ef88b422b9ee4aa2ae9224f10afd02":
    "Corviglia above St. Moritz, where Winter Olympics and World Championships were held. Lots of sun, and Switzerland's expensive winter capital.",
  "b63d5d59b7283cde4430ef60dc439bd31b07214d":
    "The linked Villars, Gryon and Les Diablerets in Vaud, with the Glacier 3000. A family ski area with a good choice of runs.",
  "f9d49079770850663f3c200a1956a203489c57ac":
    "Flumserberg is a resort above Lake Walensee with views of the Churfirsten. Quick to reach from Zurich and good for families.",
  "7512fc8f0f012bbc88e7e68cb48fdf60b8053429":
    "Linked resorts around Gstaad: Schönried, Saanenmöser, Zweisimmen and St. Stephan. A quiet region with lots of easy runs.",
  "170c8c0d276b50ceeb50658829c7dcd487fcd18c": "Saint-Luc and Chandolin in the Val d'Anniviers, on a sunny slope in Valais. Small villages with plenty of runs.",
  "73a929fdb6f99344480b7fc4e7f2e457e444b217": "Meiringen-Hasliberg in the Bernese Oberland. A family resort with views of the Wetterhorn and the Eiger face.",
  "fc37a3084eeca48d1ce164dc7a5862723aaf2013":
    "Saas-Fee, surrounded by a dozen 4,000 m peaks and free of cars. The glacier gives you skiing for most of the year.",
  "41a3d206c05cc02a76b6de6325ca161b1762cb2d":
    "The linked Andermatt and Sedrun in Uri and Graubünden. A growing resort with freeride terrain and good train connections.",
  "2cbe407409b5340a8a35266314043918b4f7526f":
    "Savognin in Graubünden, a family resort with wide runs and a view of Piz Mitgel. Calmer than the big names in the region.",
  "583dbc4651db7ebcc7875a11180b634ec108ba8a":
    "Czarna Góra-Pec is a resort in the Czech Giant Mountains, near Pec pod Sněžkou and close to the Polish border. One of the larger resorts in this part of the Sudetes.",
  "c9f7bd1feef91e49dbdae4831ed347243b5dfa33":
    "Scuol-Motta Naluns in the Lower Engadine, above a spa town with hot springs. Lots of sun and views of the Rhaetian Alps.",
  "97e9df8fc8d999cf9e62628866e49af00598fba0":
    "Engelberg-Titlis in central Switzerland, with the Titlis glacier and a rotating gondola. Known for freeriding and a long season.",
  "3c30eddac708122c98a1ad904d7a67fc8499b342": "Pizol in the canton of St. Gallen, a resort above Bad Ragaz. Wide views over the Rhine Valley.",
  "e9c0a197353bef2c6ed47d85c268582cae8ad8ea": "Belalp in Valais above Brig-Glis, overlooking the Aletsch Glacier. A quiet resort at over 3,000 m.",
  "13756027a3c85c2f3e1b8742865baa4f2469a277":
    "Corvatsch-Furtschellas in the Engadine, with a high station on Corvatsch (3,303 m). Long descents and views of the Rhaetian Alps.",
  "1871bd97633b45248e93e03d11f44d94caae83fc":
    "Grindelwald-First in the Jungfrau region, separate from Kleine Scheidegg. Runs above Lake Bachalpsee and views of the Eiger.",
  "d9ac8983541d7960d801802ce64751267338b5e4":
    "Mürren-Schilthorn in Lauterbrunnen, with a cable car up the Schilthorn (2,970 m). Known from a James Bond film and for views of the Eiger, Mönch and Jungfrau.",
  "6706227f52c321acb67f28aea019d52a65fdbeb0":
    "Gstaad-Saanen-Rougemont in the Bernese Oberland. An elegant region with wide runs and many mountain restaurants.",
  "5715439988a962bab375e89d7fcaa86583215933": "Anzère in Valais, a modern resort with views of the Pennine glaciers. Lots of sun and a family atmosphere.",
  "6fc2b7bd9404c7cf68e49ca9fd83600e3de149d4":
    "Sörenberg in the canton of Lucerne, a resort in the Entlebuch biosphere reserve. A quiet area, quick to reach from Lucerne.",
  "0ed67f04f2e5d0f8e1b8be3507c577fcfcb60215": "Unterbäch-Eischoll in Valais, a small resort on a high terrace above the Rhône. Peaceful, with plenty of sun.",
  "f04f5c36668c9ba4e5256ccbd611698f3df75688": "Melchsee-Frutt, a plateau in Obwalden with lakes and views. A family resort reached by gondola from Stöckalp.",
  "696bb1ffa7c5cbea2123abdb0821791dfaaad100":
    "Chäserrugg in the Toggenburg, with a top station designed by Herzog & de Meuron. Good views of the Churfirsten and Lake Walensee.",
  "c4b221a54713b4e084b5bae02668c68dfaf6c1e3":
    "Les Rousses lies on both sides of the border in the Jura, with downhill and cross-country runs. More family-oriented than alpine.",
  "2826e74d5f33a0bd943b7353dcda7e1419c36ace": "Brigels-Waltensburg-Andiast in Graubünden. A small resort with views of the Surselva and a calm atmosphere.",
  "a044deedf9fb7f84d9cd7c15b0d503403da71c2e": "Wildhaus in the Toggenburg, birthplace of Ulrich Zwingli. Linked with Unterwasser and Alt St. Johann.",
  "3f17bde187966cb8ca14255520bda39eb25e5baa":
    "Balme-Vallorcine, a resort on the French-Swiss border near Chamonix. A quieter alternative to the big names in the valley.",
  "f5f2c00bd39ea5b35e0c6a65ce696b312c94e0c6":
    "Disentis in Graubünden, a resort by the famous Benedictine monastery. Quiet runs and easy access on the Glacier Express railway.",
  "542b6410fa9c7dabb463c928c8a8f6b1b2087c9b":
    "Szczyrk is the largest ski resort in the Polish Beskids, with Skrzyczne and Czyrna-Solisko. Lots of runs at different levels and easy access.",
  "fd0ec06eda21e684cc4b06fe2d8d2b4f685ca07f":
    "Zieleniec in the Orlické Mountains in Lower Silesia, a ski resort on the Czech border. Good conditions for both cross-country and downhill skiing.",
  "0bd87c732c1cffdf2ef8743e9b73c520a67e6bf4":
    "Špindlerův Mlýn in the Czech Giant Mountains, one of the best-known resorts in this part of Europe. The Medvědín area is part of it.",
  "0f8835a2f4fdcb5d19a63c665a77e9e99f8aa42a":
    "Kotelnica Białczańska in Białka Tatrzańska, one of the more popular resorts below the Tatras. Good runs for beginners and families.",
  "e440360d8662ceeb6c358b6d5ad9f9614014a8a7":
    "Veľká Rača on the border of Poland, Slovakia and the Czech Republic, in the Żywiec Beskids. A small resort with runs on both sides of the ridge.",
  "c2efaa85c65b61e420ad763f405b3e66c8256cb8": "The Pilsko-Jontek complex in the Żywiec Beskids. A resort with runs below the summit of Pilsko.",
  "a12b471bc19ea23fb51bbf32dcc1c37acda7231d":
    "Kasprowy Wierch in the Tatras, reached by cable car from Kuźnice, with high-mountain-style descents. Conditions depend on the weather and the snow on the ridge.",
  "40c749774f4d6927ff84663843fbd19da9a5b4b7":
    "Czarna Góra in Sienna near Stronie Śląskie, one of the larger resorts in the Sudetes. Lifts and runs suitable for beginners too.",
  "ff5fc21811a019eb62ce83b0b8b8220dd63faec7":
    "Dwie Doliny Muszyna-Wierchomla, a resort in the Beskid Sądecki linking two stations. Lots of runs in beautiful surroundings.",
  "cfa186f0b18634684fa4889ca1a1e0a4545a25d8":
    "Szrenica Ski Arena in Szklarska Poręba, in the Giant Mountains. Descents from Szrenica, which you reach from town by chairlift.",
  "0db577978d2d6cad099d38cdd8e7f4a9da2c8dd3":
    "Jaworzyna Krynicka in Krynica-Zdrój, in the Beskid Sądecki, with a gondola to the summit. One of the more popular resorts in this part of Poland.",
  "5bf24db989106f3eac5533e9e82b082a2edc473e": "Słotwiny Arena in Krynica-Zdrój, in the Beskid Sądecki. A resort with several runs and chairlifts.",
  "eec2998c17e39ed31d916fb6aee12d2585b46ef8": "Master-Ski, a small resort in Lesser Poland. Short runs, good for learning.",
  "696c90a567b6b3dbd36e7e1d92c0aad4d8a8f858": "Karpacz Ski Arena at the foot of Śnieżka in the Giant Mountains. A resort with several runs and good access.",
  "6cd36457c09b291433ae3aed935c90e77836ac6e":
    "Deštné in the Orlické Mountains, a resort on the Czech side but close to the Polish border. Family runs in low mountains.",
  "e5fb16a7f569ff8d6a0201e790b3b4ff32d30450": "Cieńków, a small resort in Silesia. Short runs, enough for a day trip.",
  "r-malbun":
    "Liechtenstein's only ski resort. About 23 km of runs between 1,600 and 2,000 m, mostly easy and intermediate, so good for families. Switzerland and Austria are close by.",
  "r-zugspitze":
    "Germany's highest ski area, on the Zugspitzplatt glacier plateau beneath the country's highest peak (2,962 m). The runs are shorter than in Garmisch-Classic, but the snow lasts long here. You get to the top by cog railway or cable car.",
  "r-oberjoch":
    "A resort in the Allgäu on the Austrian border, with runs on both sides of the Oberjoch pass. About 32 km of runs, mostly easy and intermediate, good for families.",
  "r-sudelfeld":
    "The largest ski area in the Bavarian Alps, near Bayrischzell, with about 31 km of runs. Easy to reach from Munich and Rosenheim, so it can get crowded at weekends.",
  "r-brauneck":
    "A resort above Lenggries with about 30 km of runs from 700 to about 1,700 m and the Brauneckbahn gondola. Good for intermediates and close to Munich.",
  "r-balderschwang":
    "A small municipality in the Allgäu, the highest in Germany, with about 41 km of runs, largely linked with the Hörnerdörfer. The snow holds well and the slopes are quieter than in Garmisch.",
  "r-nebelhorn":
    "A high-mountain resort above Oberstdorf, with the Nebelhorn peak (2,224 m) reached by cable car. There are few runs (about 13 km), but the descents are long and the views take in the Allgäu Alps.",
  "h-zermatt":
    "A village beneath the Matterhorn, car-free, with a cog railway up the Gornergrat. The most famous view in the Alps, with trails from easy walks to climbs towards the summit.",
  "h-grindelwald":
    "A valley beneath the Eiger north face, with lifts to First and Kleine Scheidegg. Lots of easy trails with glacier views and harder high-mountain routes.",
  "h-lauterbrunnen":
    "A narrow valley with rock walls and dozens of waterfalls. A good base for walks along the valley and trips by train to Mürren and Wengen.",
  "h-kandersteg":
    "An alpine village with Oeschinensee, one of Switzerland's best-known mountain lakes. Easy to reach from Bern, with trails from family walks to full-day hikes.",
  "h-pontresina":
    "The Engadine with the Bernina massif, glaciers and lakes at over 1,800 m. Lifts and buses make the viewpoints easy to reach, and St. Moritz is right next door.",
  "h-hallstatt":
    "The Hallstatt-Dachstein region, a UNESCO site with a lake, a salt mine and the Dachstein plateau. Trails run from the lakeshore to high viewpoints reached by the Krippenstein cable car, and there are ice caves nearby.",
  "h-mayrhofen":
    "The main resort of the Zillertal in Tyrol, with valleys below glaciers and long trails to mountain huts. In summer, lifts run from here up to several peaks.",
  "h-heiligenblut":
    "A village beneath the Grossglockner, Austria's highest mountain (3,798 m), in the Hohe Tauern park. The area is known for the Pasterze glacier and the Grossglockner High Alpine Road.",
  "h-garmisch":
    "Garmisch-Partenkirchen in Bavaria is the base for the Zugspitze (2,962 m), Germany's highest peak. Nearby are the Partnach Gorge, Lake Eibsee and trails in the Wetterstein range. The hiking season runs from June to October, and in winter there is a ski resort.",
  "h-berchtesgaden":
    "Berchtesgaden National Park is Germany's only alpine national park. Electric boats sail on the fjord-like Königssee, with the Watzmann (2,713 m) rising above it. The best season is June to October.",
  "h-chamonix":
    "Chamonix lies beneath Mont Blanc (4,806 m) and is the base for the Tour du Mont Blanc. Cable cars, including the one to the Aiguille du Midi, quickly lift you to scenic terraces, and the Mer de Glace glacier is the easiest to see. The best season is July to September.",
  "h-gavarnie":
    "The Cirque de Gavarnie is a huge rock amphitheatre (UNESCO) with one of Europe's highest waterfalls. It lies in the Pyrenees National Park, and the trail from the village is simple and scenic. The best time is June to September.",
  "h-cauterets":
    "Cauterets is a former spa town at the entrance to the Pyrenees National Park. From here you head to the Pont d'Espagne waterfall valley and Lake Gaube, and on towards the Vignemale, the highest French peak in the Pyrenees. A good base for a week of easy and moderate trails.",
  "h-cortina":
    "The capital of mountain sports in the Dolomites, host of the 1956 and 2026 Winter Olympics. Around it are jagged spires, First World War trenches and huts visible from the valley.",
  "h-tre-cime":
    "The area around Tre Cime di Lavaredo and Lake Misurina, the heart of the Sexten Dolomites. A classic loop around the three peaks, huts beneath the walls, First World War battlefields on Monte Piana and the Cadini spires. Access is by a toll road to Rifugio Auronzo, with a shuttle to the car park in season.",
  "h-braies": "Lake Braies (Pragser Wildsee) in the Sexten Dolomites, with emerald water and wooden rowing boats. Alta Via 1 starts here.",
  "h-alpe-di-siusi":
    "The largest high-altitude meadow in Europe, with views of the Sciliar massif and the Sassolungo. A good place for easy walks and family trails.",
  "h-seceda": "The Seceda ridge in the Odle group in the Val Gardena Dolomites, with jagged spires above green meadows. Reached by cable car from Ortisei.",
  "h-val-di-funes":
    "A valley with the little church of Santa Maddalena against the Odle walls, one of the most photographed places in the Dolomites. Quieter than the neighbouring valleys.",
  "h-courmayeur":
    "A town at the foot of Mont Blanc on the Italian side, in the Aosta Valley. Access to the Val Veny, Val Ferret and the Tour du Mont Blanc trails.",
  "h-cinque-terre": "Five colourful villages on the cliffs of the Ligurian coast, a UNESCO site. Trails link them through vineyard terraces and sea cliffs.",
  "h-bled":
    "Bled is a famous glacial lake in the Julian Alps, with an island and church in the middle and a castle on a cliff. Nearby are the Vintgar Gorge and viewpoints. Best early in the morning, as it can be crowded in season.",
  "h-bohinj":
    "Bohinj is Slovenia's largest lake, in the heart of Triglav National Park. The area is known for the Savica waterfall, the Vogel cable car and trails towards Triglav. Quieter than Bled and good for a few days of hiking.",
  "h-zakopane":
    "The capital of the Polish Tatras and the place with the most trails in Poland: Morskie Oko, Giewont, Kasprowy Wierch, the Kościeliska Valley and many more. Trails range from walks to routes with chains.",
  "h-szczyrk":
    "A town in the Silesian Beskids with trails up Skrzyczne (1,257 m), the highest peak of the range, and Klimczok. In winter it is a large ski resort.",
  "h-zawoja":
    "A village at the foot of Babia Góra (1,725 m), one of Poland's highest mountains outside the Tatras. The trail to Diablak has sharp weather changes and wind.",
  "h-karpacz":
    "Karpacz and the area around Śnieżka (1,603 m), the highest mountain in the Giant Mountains, with the Small Pond Cirque and Wang. Lots of ridge trails with views of the Czech Republic.",
  "h-bieszczady":
    "Wetlina and the area around the połoniny (mountain meadows): Połonina Wetlińska and Połonina Caryńska. Wide views above the treeline and few people outside the season.",
  "h-szczawnica": "A spa town at the foot of the Pieniny with the Three Crowns and Sokolica. The Dunajec Gorge and raft trips are part of the outing.",
  "h-klodzko":
    "The Kłodzko Valley with the Szczeliniec Wielki and the Errant Rocks in the Table Mountains, and the Śnieżnik. Rock towns and mazes of crevices.",
  "h-rabka":
    "The Gorce with Turbacz (1,310 m) and the Beskid Wyspowy. Gentler mountains with clearings and views of the Tatras, popular with people looking for quiet.",
  "h-pilsko":
    "Pilsko (1,557 m) and the Żywiec Beskids, the second-highest massif after Babia Góra in this part of the Beskids. Views of the Tatras from the summit clearings.",
  "h-slezanie":
    "Ślęża and Łysica, two symbols of the Crown of Polish Mountains in the lower ranges. Shorter trails, but with interesting cult history and rocks.",
  "h-alpstein":
    "The Alpstein range with the Säntis (2,502 m), the traditional village of Appenzell and the lakes Seealpsee and Fälensee. More pastoral than high-mountain in feel, plus the gentler Gäbris and Hundwiler Höhi hills with views of Lake Constance.",
  "h-melchsee": "A plateau with a lake at about 1,900 m, reached by gondola from Stöckalp. Quiet trails around the lakes, and skiing and sledding in winter.",
  "h-meiringen":
    "The Haslital valley in the Bernese Oberland, known for the Aare Gorge and the Reichenbach Falls. A convenient base for trails towards the Grimsel and Hasliberg.",
  "h-engelberg":
    "A valley beneath the Titlis (3,239 m) with a glacier, home to one of the larger ski resorts in central Switzerland in winter. In summer there are trails around lakes Trübsee and Engstlensee.",
  "h-luzern":
    "The area around Lake Lucerne with the Rigi, Pilatus and Stoos. Mountain views without long journeys, and cog railways and steamboats take you almost to the trails.",
  "h-interlaken":
    "A town between lakes Thun and Brienz, a base for trips into the Oberland. Nearby are viewpoints, lakes and a steam railway up the Brienzer Rothorn.",
  "h-aletsch":
    "The area around the largest glacier in the Alps, on the terraces of Riederalp and Bettmeralp, a UNESCO site. Trails with little climbing and views of the glacier.",
  "h-saasfee": "A village surrounded by a dozen 4,000 m peaks, free of cars. The Fee Glacier is there all year, and trails lead towards glaciers and huts.",
  "h-verbier": "A large resort in Valais with wide views of Mont Blanc and the Grand Combin. High-mountain trails, and Lake Champex-Lac is nearby.",
  "h-creux":
    "A huge rock amphitheatre in the Swiss Jura, with a drop of about 150 m. One of the most popular short trails outside the Alps, with a chance of seeing ibex.",
  "h-lotschental":
    "An isolated valley in Valais with traditional villages and views of the Langgletscher. One of the quieter and wilder valleys in Switzerland.",
  "h-ticino":
    "The Italian-speaking part of Switzerland with a warmer climate, stone villages and the crystal-clear Verzasca river. A good place to go when the weather is bad in the Alps.",
  "h-flims": "A Surselva region with the Rhine Gorge (called the Swiss Grand Canyon) and Lake Caumasee. Trails with views of the Tschingelhörner and Segnes.",
  "h-arosa":
    "The area around Davos and Arosa with high-altitude lakes, trails with views of the Schiahorn and lifts. Convenient routes, both family-friendly and longer.",
  "h-pizol":
    "The Pizol and Churfirsten area, with the distinctive seven peaks above Lake Walensee. The Five Lakes Walk, a trail past five lakes beneath the Pizol, is popular.",
  "h-gstaad": "A gentler region of the Bernese Alps with green valleys, waterfalls and the Les Diablerets glacier nearby. A quieter alternative to Interlaken.",
  "h-elm": "A small valley in the canton of Glarus with the Sardona Tectonic Arena, a UNESCO site. You can see older rocks thrust over younger ones here.",
  "h-carezza":
    "Lake Carezza (Karersee) beneath the Latemar massif, with a reflection of the mountains that changes colour. The area also has trails on the Latemar.",
  "h-marmolada":
    "The Queen of the Dolomites (3,343 m), the highest massif in the region, with a glacier on the north face. The area around Passo Fedaia has trails to huts and lakes.",
  "h-como":
    "Lake Como in Lombardy, Y-shaped and surrounded by mountains rising straight from the water. Trails run along the shore and up to peaks with views of the Alps.",
  "h-gran-paradiso":
    "Italy's oldest national park, with alpine ibex and the Gran Paradiso (4,061 m). The village of Cogne is the starting point for the Valnontey and Lillaz valleys.",
  "h-amalfi": "A coast in southern Italy with cliffs and towns clinging to the slopes. Trails run high above the sea, with views of Capri.",
  "h-etna": "Europe's highest active volcano (about 3,300 m), in Sicily. Easy routes around the side craters and guided trips to the main craters.",
  "h-sardynia":
    "Eastern Sardinia with canyons and limestone cliffs above the sea. The Gorropu Gorge and the Selvaggio Blu trail are among the most demanding routes on the island.",
  "h-garda": "Italy's largest lake, surrounded by the Monte Baldo range to the east. You can hike up or take the cable car from Malcesine.",
  "h-cervinia":
    "A village at the foot of the Matterhorn on the Italian side, known as Cervino, at about 2,000 m. Trails to lakes and huts with views of the mountain's face.",
  "h-krimml":
    "The Krimml Falls drop about 380 m in three cascades and are among the highest in Europe. Further on are valleys in the Hohe Tauern National Park.",
  "h-innsbruck":
    "The capital of Tyrol, with the Nordkette mountains right above the city. A cable car from the centre lifts you above 2,000 m in a few minutes.",
  "h-stubai": "A valley south of Innsbruck, with the Stubai Glacier and the long Stubaier Höhenweg trail. The huts are fairly close together.",
  "h-schladming": "A ski town in Styria at the foot of the Dachstein massif. In summer, trails lead through the lake valleys of the Schladminger Tauern.",
  "h-zell-kaprun": "Zell am See by the lake and Kaprun beneath the Kitzsteinhorn glacier in the Hohe Tauern park. Alpine views from the lifts and trails.",
  "h-achensee":
    "The largest lake in Tyrol, called the Tyrolean fjord, surrounded by the Karwendel and Rofan. It has several scenic trails and a route up to the peaks.",
  "h-schafberg": "The Schafberg peak above Lake Wolfgangsee, with a cog railway from St. Wolfgang. Views of the Salzkammergut and several lakes.",
  "h-wilder-kaiser": "The Wilder Kaiser massif, a wall of rock above Tyrol with limestone peaks up to 2,300 m. Known for hut-to-hut trails and via ferratas.",
  "h-oberstdorf":
    "Oberstdorf in the Allgäu is Germany's southernmost town. From here you walk to the Breitach Gorge and up the Allgäu Alps, including longer hut-to-hut routes. Good for a week of hiking with easy and hard trails.",
  "h-fussen":
    "Füssen is the base for the castles of Neuschwanstein and Hohenschwangau. From here you can hike or take the cable car up the Tegelberg (1,720 m), where paragliders take off. Good for a short visit combined with sightseeing.",
  "h-sachsische-schweiz":
    "Saxon Switzerland National Park has sandstone rocks above the Elbe, the Bastei platform and a wide network of easy trails. The Malerweg trail is also well known. Best early in the morning, as it is crowded in season.",
  "h-brocken":
    "The Brocken (1,141 m) is the highest peak in the Harz, often shrouded in mist and known from German witch legends. A steam railway, the Brockenbahn, runs to the summit. The trails are easy and good all year.",
  "h-walchensee":
    "Walchensee is one of the largest and deepest lakes in the German Alps, with turquoise water. Above it rise the Herzogstand (1,731 m) and Heimgarten, and Lake Kochelsee is nearby. Good in summer and autumn.",
  "h-annecy":
    "Annecy lies on one of the cleanest lakes in the Alps. The surrounding hills, including the Semnoz ridge, give views of the lake and Mont Blanc, and you can swim in the lake after a walk. Good in summer and early autumn.",
  "h-sixt":
    "Sixt-Fer-à-Cheval is a quieter corner of Haute-Savoie, with a nature reserve and the Cirque du Fer à Cheval, whose walls reach several hundred metres. Waterfalls and quiet valleys contrast with crowded Chamonix. It is best to start the day here before noon.",
  "h-vanoise":
    "Pralognan-la-Vanoise is the base for Vanoise National Park, France's first national park (1963). Glaciers, high-altitude lakes and ibex are the main attractions. The GR 55 trail runs through the heart of the park.",
  "h-la-grave":
    "La Grave lies at the foot of La Meije (3,984 m) in the Écrins National Park. It is a low-key village with rugged scenery and little tourist infrastructure, but excellent views of the glaciers. Best for people who like quiet.",
  "h-calanques":
    "Calanques National Park between Marseille and Cassis has limestone cliffs dropping into turquoise coves. In summer, when there is a fire risk, access to some trails may be restricted or banned, so check the notices before you set out. The best time is spring and autumn.",
  "h-korsyka":
    "The GR20 in Corsica is one of the hardest long-distance trails in Europe, about 180 km from Calenzana in the north to Conca in the south. The route is rocky and steep, and the season runs from June to September. You can walk just selected sections, for example around Monte Cinto (2,706 m).",
  "h-ventoux":
    "Mont Ventoux (1,912 m) is the limestone giant of Provence, known from Tour de France stages. The summit is bare and exposed to the strong mistral wind, so the weather can be harsher than in the valleys. The views reach the Alps and the Mediterranean.",
  "h-verdon":
    "The Verdon Gorge is the deepest gorge in France, with a turquoise river and vertical walls up to about 700 m. Trails run along the bottom or on ledges on the rim, and the season runs from April to October. It is crowded and very hot in summer.",
  "h-krynica":
    "A spa town in the Beskid Sądecki with the Jaworzyna Krynicka (1,114 m), reached by gondola. Quiet trails through forest and plenty of viewpoints.",
  "h-lackowa":
    "Two peaks of the Beskid Niski: Lackowa (997 m) and Magura Wątkowska. Wild, little-visited trails with First World War cemeteries along the way.",
  "h-izery": "The Jizera Mountains with Świeradów-Zdrój, Stóg Izerski and peat bogs. A good base for easy trips, with a gondola up Stóg nearby.",
  "h-sowie": "The Owl Mountains with Wielka Sowa (1,015 m) and a lookout tower. A low range with gentle trails and the Osówka underground complex nearby.",
  "h-walbrzych": "Wałbrzych with Chełmiec and Książ Castle, one of the largest castles in Poland. Short trails combined with sightseeing.",
  "h-nz-tongariro":
    "Tongariro National Park with the volcanoes Ngauruhoe, Tongariro and Ruapehu, a UNESCO site. The Lord of the Rings films used it as Mordor.",
  "h-nz-aoraki": "Aoraki / Mount Cook National Park, with New Zealand's highest peak (3,724 m) and glaciers. Trails to tarns, huts and viewpoints.",
  "h-nz-milford": "Fiordland, a land of fjords and rainforest in the south-west of New Zealand. Home to the Milford Track, Kepler Track and Milford Sound.",
  "h-nz-wanaka": "A town on Lake Wanaka in the heart of the Southern Alps. Roy's Peak is one of the most photographed trails in New Zealand here.",
  "h-nz-queenstown": "An extreme-sports town on Lake Wakatipu, surrounded by the Remarkables. Access to the Ben Lomond tracks and trails in Glenorchy.",
  "h-nz-abel-tasman":
    "A national park with golden beaches and forest at the top of the South Island. The main track is easy, and part of it can be paddled by kayak.",
  "h-nz-franz-josef": "The Franz Josef and Fox glaciers descend in the Southern Alps almost to the rainforest. Trails to the glacier tongues and lakes.",
  "h-nz-arthurs-pass": "A pass and national park in the Southern Alps, with kea, streams and waterfalls. Fierce weather.",
  "h-nz-taranaki":
    "The volcanic cone of Taranaki (2,518 m) rising alone above the plain, perfectly symmetrical. Trails around it with the cone reflected in lakes.",
  "h-nz-tekapo": "Lake Tekapo with milky turquoise water, in the Mackenzie Country, with a dark sky reserve. Known for the Church of the Good Shepherd.",
  "h-nz-rotorua": "A town in a geothermal area of the North Island, with Māori culture. Redwood forests and hot springs nearby.",
  "h-nz-coromandel": "A peninsula east of Auckland with beaches and forest. Known for Cathedral Cove and Hot Water Beach.",
  "h-nz-waitomo": "The Waitomo caves, where glow-worms form a ceiling of blue points. You tour them by boat in the dark.",
  "h-nz-cape-reinga":
    "New Zealand's northern tip with a lighthouse, where in Māori belief spirits depart to the land of the ancestors. The Te Paki dunes are nearby.",
  "h-pl-roztocze": "A hilly region in eastern Poland, with fir forests and cascades called Szumy on the Tanew river. Quiet and little crowded.",
  "h-pl-sokoliki": "The Kraków-Częstochowa Jura with limestone rocks, castles and caves. A popular place for climbing and for walks with views.",
  "h-pl-ojcow":
    "Poland's smallest national park, with the Prądnik Valley, the Hercules' Club rock and the castle at Pieskowa Skała nearby. Short trails in an interesting limestone landscape.",
  "h-ch-sils": "A quiet village on Lake Silsersee, remembered by Nietzsche. Flat walks in the Fex valley and around the lakes.",
  "h-ch-val-bavona": "A wild valley with stone villages and the Foroglio waterfall. Walks on old paths with views of granite walls.",
  "h-ch-derborence": "A reserve by a lake formed after a rockslide. Near the Glacier 3000.",
  "h-ch-mythen": "Two sharp peaks above the town of Schwyz, with one of the best views of Lake Lucerne.",
  "h-ch-bergun": "A village on the Rhaetian Railway, a UNESCO site. The trail follows its loops, viaducts and tunnels.",
  "h-ch-zernez": "Switzerland's only national park, with strict nature protection. A good chance of seeing ibex and chamois.",
  "h-ch-zinal": "A valley with a view of the Weisshorn and Zinalrothorn, one of the less-visited ones in Valais.",
  "h-ch-leukerbad": "A spa town with thermal baths beneath the Gemmi wall. A good base for walks to the pass and nearby trails.",
  "h-ch-lugano": "A lakeside town with the hills of Monte Brè and San Salvatore. A Mediterranean feel just beyond the Alps.",
  "h-ch-moleson": "A peak above the town of Gruyères, known for its cheese and views of the Bernese Alps and Lake Geneva.",
  "h-ch-lavaux": "Terraced vineyards above Lake Geneva, a UNESCO site. A walk with views of the water and the Alps.",
  "h-it-rosetta": "The bleak Pale di San Martino plateau, with a lunar landscape. Easier trails near Passo Rolle.",
  "h-it-dobbiaco": "A basin with Lake Dobbiaco and the Prato Piazza plateau, with views of Croda Rossa and Cristallo.",
  "h-it-ortler": "A village at the foot of the Ortler, the highest peak in South Tyrol, in Stelvio National Park.",
  "h-it-nivolet": "A high plateau with lakes, west of Gran Paradiso. The access road is among the most scenic in the Alps.",
  "h-it-mottarone": "A peak with views of Lake Maggiore, Lake Orta and the Alps as far as Monte Rosa. Reached by cable car from Stresa.",
  "h-it-portofino": "A peninsula with narrow paths between rock and sea. You can only reach the abbey of San Fruttuoso on foot or by boat.",
  "h-it-gran-sasso": "The highest mountains of the Apennines, with the Campo Imperatore plateau, called Little Tibet. Home to the Corno Grande (2,912 m).",
  "h-it-stromboli": "A volcanic archipelago north of Sicily. Stromboli is one of the most active volcanoes in the world.",
  "h-it-brenta": "Dolomites west of the Adige, with narrow ledges and via ferratas. Trails in the Adamello Brenta Park.",
  "h-it-fusine": "Two alpine lakes reflecting the Mangart peak, right on the Slovenian border.",
  "h-it-vesuvio": "The volcano above the Bay of Naples, the same one that buried Pompeii. A short trail to the crater.",
  "h-it-capri": "An island in the Bay of Naples with cliffs and viewpoints. Walking trails without cars.",
  "h-at-kitzbuhel": "A town known for skiing; in summer a base for gentle trails in the Kitzbühel Alps.",
  "h-at-obergurgl": "The highest parish in Austria, in the Ötztal Alps. A valley with a glacier and peat bogs.",
  "h-at-lech": "A village known for skiing; in summer the starting point for the Lechweg and trails in the limestone Alps.",
  "h-at-silvretta": "A high plateau above the Silvretta reservoir, with views of the Piz Buin and Silvrettahorn glaciers.",
  "h-at-untersberg": "A massif on the Bavarian border, with a cable car from Grödig. Views of Salzburg and the Alps.",
  "h-at-lienz": "Limestone spires in eastern Tyrol, called the Lienz Dolomites.",
  "h-at-umbalfalle": "A cascade of waterfalls on the Isel river, in the Hohe Tauern National Park.",
  "h-at-weissensee": "The highest lake in Carinthia, with very clear water and a path around the shore.",
  "h-at-ausseerland": "A landscape of lakes in the Salzkammergut, with legends of treasure hidden in the Toplitzsee.",
  "h-at-wachau": "The Danube valley with vineyards and medieval towns, a UNESCO site.",
  "h-at-alpbachtal": "A valley in the Kitzbühel Alps, considered one of the most beautiful villages in Austria.",
  "h-at-karwendel": "Austria's largest nature park, with limestone ridges and trails through wild valleys.",
  "h-at-traunsee": "A lake in the Salzkammergut, with the Traunstein massif rising above it.",
  "h-nz-rangitoto": "A volcanic island in the Hauraki Gulf, 15 minutes by ferry from Auckland. The volcano is about 600 years old.",
  "h-nz-tarawera": "A waterfall that flows straight out of the rock above the Tarawera river.",
  "h-nz-taupo": "New Zealand's largest lake, with the mighty Huka Falls on the Waikato river.",
  "h-nz-te-mata": "A peak with views of Hawke's Bay and the vineyards, regarded as a symbol of the region.",
  "h-nz-kaikoura": "A town between mountains and sea, known for whales and seals on the peninsula.",
  "h-nz-nelson-lakes": "A mountain park with the glacial lakes Rotoiti and Rotoroa, popular in summer and winter.",
  "h-nz-godley": "Cliffs on the Banks Peninsula, with views of Christchurch and the sea.",
  "h-nz-rakiura": "New Zealand's third-largest island, with kiwi living in the wild and trails through forest.",
  "h-nz-westport": "The area of a former coal mine, with a trail along an old railway through a gorge.",
  "h-nz-east-cape": "The easternmost tip of New Zealand, where the first rays of sunlight fall on the country.",
  "h-film-hobbiton": "The Shire film set from The Lord of the Rings and The Hobbit trilogies, on a private sheep farm. You can only visit it on a guided tour.",
  "h-film-edoras":
    "A lone hill in the Rangitata river valley on which Edoras, the capital of Rohan, was built. Today only the rock stands here, and the view is breathtaking.",
  "h-film-pelennor":
    "The area around Twizel where the Battle of the Pelennor Fields from The Return of the King was filmed. A broad valley beneath the Southern Alps.",
  "h-film-glenorchy": "A village on Lake Wakatipu and the Paradise valley, where Isengard and Lothlórien were filmed. Among beech trees and mountains.",
  "h-film-rivendell": "Kaitoke Regional Park near Wellington, where Rivendell, the home of the elves, was built. Only forest and the Pakuratahi river remain.",
  "h-film-putangirua": "Rock spires where the Paths of the Dead from The Return of the King were filmed. The area is wild, in the south of the North Island.",
  "h-film-arrowtown": "A former gold-rush town on the Arrow river. The Ford of Bruinen crossing scene from The Fellowship of the Ring was filmed here.",
  "h-film-pelorus":
    "A reserve with the Pelorus river, where the dwarves' escape in barrels from The Hobbit was filmed. The water here is clear and very green.",
  "h-film-caserta":
    "The Royal Palace of Caserta, the Naboo interiors from The Phantom Menace and Attack of the Clones. A baroque complex with gardens and a cascade.",
  "h-film-solden": "A resort in the Ötztal with the modern glacier building Ice Q on the Gaislachkogl. It appears in a scene in the Alps in Spectre.",
  "h-film-mondsee":
    "A village on Lake Mondsee, with the basilica of the wedding of Maria and Captain von Trapp in The Sound of Music. Meadows and mountains nearby.",
  "h-film-flockhill":
    "An area of rock outcrops and green valleys in the Southern Alps, on the road to Arthur's Pass. The great Battle of Narnia in The Lion, the Witch and the Wardrobe was filmed here.",
  "h-film-elephantrocks": "Limestone outcrops in the Waitaki valley, near Duntroon. Aslan's camp in The Lion, the Witch and the Wardrobe was set up here.",
  "h-film-bovec": "A town in the Soča valley, beneath Triglav park. The bridge with the Telmarine battle in Prince Caspian was built here.",
  "h-film-brion": "Carlo Scarpa's modernist cemetery near Asolo. In Dune: Part Two it is the interiors of the Corrino imperial court.",
  "h-li-liechtenstein":
    "A tiny principality between Switzerland and Austria, with the Rätikon mountains above the Rhine valley. The Fürstensteig with the Drei Schwestern is a classic, and there are huts along the Liechtensteiner Höhenweg. In summer the trails are open from June to October.",
  "h-at-brandnertal-ratikon":
    "The Brandnertal valley beneath the Rätikon in Vorarlberg. Lünersee is a reservoir at about 1,970 m, reached by cable car from Brand. The Rätikon's highest peak, Schesaplana (2,965 m), is a demanding full-day goal.",
  "h-at-vorarlberg-bodensee":
    "The Rhine valley and the area around Lake Constance, with the Pfänder above Bregenz and the Rappenloch Gorge near Dornbirn. Good for short, easy trips from the cities. Feldkirch has the medieval Schattenburg castle.",
  "h-ch-bad-ragaz":
    "A spa town at the foot of the Pizol. The main attraction is the Tamina Gorge with a hot spring at Bad Pfäfers. Good for an easy day, including in poorer weather.",
  "h-de-tegernsee":
    "Lake Tegernsee at the foot of the Bavarian Alps, with a cable car up the Wallberg (1,722 m). Good for easy trails with views of the lake. You can swim in summer, and the area has lovely colours in autumn.",
  "h-de-lenggries": "Lenggries in the Isar valley is the base for the Brauneck (1,555 m), with a gondola and simple trails. Good for a day trip from Munich.",
  "h-de-chiemgau":
    "The Chiemsee, called the Bavarian sea, with the islands Herreninsel and Fraueninsel, and the Kampenwand (1,669 m) above Aschau. Easy walks by the water and climbs with a cable car.",
  "h-de-bayrischzell":
    "Bayrischzell is the base for the Wendelstein (1,838 m), with a cable car and Germany's oldest cog railway. Nearby are the Tatzelwurm waterfalls. In winter the Sudelfeld resort operates.",
  "h-de-oberammergau":
    "Oberammergau, known for its Passion plays and painted houses, with a cable car up the Laber (1,686 m). Nearby are Ettal Abbey and Ludwig II's Linderhof Palace. Good for easy trips from Garmisch-Partenkirchen.",
  "h-vallouise":
    "The Vallouise valley is the gateway to the Écrins National Park. From Pré de Madame Carle, trails lead to glaciers and huts beneath the Barre des Écrins.",
  "h-oisans": "The Oisans is the heart of the Dauphiné Alps: the Vénéon valleys, high-altitude lakes and glaciers in the Écrins National Park.",
  "h-contamines": "A quiet valley at the foot of Mont Blanc, through which one stage of the Tour du Mont Blanc runs.",
  "h-mercantour":
    "Mercantour National Park combines mountains with a Mediterranean influence. The Vallée des Merveilles is known for thousands of prehistoric rock carvings.",
  "h-neouvielle": "The Néouvielle Reserve is one of the most beautiful parts of the French Pyrenees, with dozens of glacial lakes and pine forests.",
  "h-canigou": "Pic du Canigó is the sacred mountain of the Catalans and the easternmost 2,000 m peak of the Pyrenees.",
  "h-ossau": "The distinctive twin-horned Ossau peak is the symbol of the Atlantic Pyrenees, and the Ossau valley leads to high-altitude lakes.",
  "h-vercors": "The Vercors massif is a limestone plateau with cliffs, gorges and the distinctive Mont Aiguille above Grenoble.",
  "h-chartreuse": "The Chartreuse is a massif above Grenoble and Chambéry with cliffs, forests and rocky ridges.",
  "h-owernia": "The extinct volcanoes of the Auvergne form a landscape listed by UNESCO.",
  "h-wogezy": "The Vosges are low, forested mountains with broad ridges and glacial lakes.",
  "h-bretania": "The GR34, called the Sentier des Douaniers, runs along the entire Brittany coast with cliffs and rocks of pink granite.",
  "h-etretat": "The white cliffs of Étretat with their rock arches are one of the best-known views in Normandy.",
  "04d84a3789b94eba19ce3c951fece8117d931c03":
    "Alta Badia in the Dolomites, part of the Sellaronda, with Corvara, La Villa and Colfosco. Known for the Gran Risa run (World Cup giant slalom) and for food that is among the best of any Italian resort.",
  "fca6e2a27977f0cdca3016e8e9c4a9a643d53f2b":
    "Val Gardena with Ortisei, Santa Cristina and Selva, home of the Saslong run (World Cup downhill). Part of the Sellaronda, with views of the Sassolungo and Seceda.",
  "02196b1e0dd473176e265318bc9c06e22df53ace":
    "Cortina d'Ampezzo, the queen of the Dolomites, host of the 1956 and 2026 Winter Olympics. The Tofane, Faloria and Cristallo, with Dolomite walls above the town.",
  "3768b8c925737d2bdad4ea978f036485c508a6b3":
    "The Sexten ski area in the Sexten Dolomites, with views of the Tre Cime di Lavaredo. Slopes in the sunny Alta Pusteria, good for families and intermediates.",
  "4c87ad2b81e6af13513c56907fa5850c59fa5e32":
    "Livigno in a high valley by the Swiss border at about 1,800 m, a duty-free zone. Reliable snow, a long season and a good snowpark.",
  "0295b1657f53d93d0eb1fd692993c0d2909d6d73":
    "Kronplatz (Plan de Corones) is a broad panoramic mountain served by lifts from several sides. Evenly groomed runs and a view of the Dolomites from the top.",
  "064c258440982ec02bbffeb24ad3acffc7fa5ef0":
    "La Thuile in the Aosta Valley, linked with French La Rosière (Espace San Bernardo). Quieter than the bigger resorts, with large slopes and good snow.",
  "e615b3d384f0063fb20af785b477a97fdce907bc":
    "Val di Fassa with Canazei, Campitello and Pozza di Fassa. Linked with the Sellaronda, with access to Passo Pordoi and views of the Marmolada.",
  "5ffd86e2374dc98261a846de36bfc510ab758dfc":
    "Monterosa Ski links the valleys of Champoluc, Gressoney and Alagna beneath Monte Rosa. Known for freeriding and wide runs, reaching about 3,300 m.",
  "5dc251b4f21c4dba246f745b3d00859d183d5d06":
    "Nassfeld on the Italian-Austrian border, in Carinthia, one of the larger ski areas in this part of the Alps. Lots of sun and family runs on both sides of the border.",
  "f8176e48416adcfc9118014d5c390cd2099a6a18":
    "La Rosière is a French resort linked with Italian La Thuile (Espace San Bernardo). South-facing runs, plenty of sun and views of Mont Blanc.",
  "12680fc9a50678784c430e16dd665faa22a6c47c":
    "Roccaraso-Rivisondoli in Abruzzo, one of the largest ski areas in the central and southern Apennines. Runs with views of the Majella mountains.",
  "b1a655113e872a26a397061747cc833b8a6932b2":
    "Montgenèvre on the French side of the pass, linked with the Italian Via Lattea (Sestriere, Sauze d'Oulx, Sansicario, Claviere). A large ski area with plenty of sun.",
  "d68b7ce7be8a7b5b3a0e020eeb9dce4770f0da6b":
    "Klausberg Skiarena in the Valle Aurina (Ahrntal) in South Tyrol. A quiet family resort, easy to reach from the valley.",
  "dcb15d6d8592e307e3cf6da3bc1dd4e759d75d90":
    "Seiser Alm (Alpe di Siusi) is the largest high-alpine meadow in Europe, with views of the Sciliar and the Sassolungo. Gentle runs and a family feel.",
  "35a6ed0e1f5424feddcbc15b62e84b1b97f07624":
    "Sestriere in Piedmont, at about 2,035 m, host of the 2006 Winter Olympics. The main resort of the Via Lattea, with wide runs and a long season.",
  "a82f34f376325886d7e9645f44a5f0e20084e78f":
    "Sauze d'Oulx in the Via Lattea, known for freeriding and nightlife. Good runs for beginners and more experienced skiers alike.",
  "fd830ae87b04dcc7ab252d9b7f21cb21029dd61f":
    "Madonna di Campiglio in the Brenta Dolomites, linked with Pinzolo and Folgarida-Marilleva. An elegant resort, known for the World Cup night slalom 3Tre.",
  "bffad13dcc96a8c292c819dc670726b0be3a7f5d":
    "Ponte di Legno-Tonale on the border of Lombardy and Trentino, with the Presena glacier. A long season and runs up to 3,000 m.",
  "80f1b9fb69d6d58d8c0211a019de956673e86a18":
    "Pila above Aosta, reached by gondola straight from the town. Views of Mont Blanc, the Matterhorn and Monte Rosa.",
  "00e3880c19b3ca1bb412d2274d3c15bf4a2598f9":
    "Ski Civetta in the Zoldo valley and Alleghe, beneath the face of the Civetta. Quieter than the big Dolomite resorts, with good runs.",
  "26affab63c6efa3eb88812bf68e50db4ff988dbe":
    "San Pellegrino-Falcade in the Dolomites, linked with Moena and Val di Fassa. Runs beneath the Marmolada group and plenty of sun.",
  "8ebb23da67e4e5ad4059d78ad442e7694eccfb2f":
    "Nauders in Tyrol, near the borders of Austria, Italy and Switzerland. A resort on the Reschen pass with wide runs and Alpine views.",
  "712f8e147bed9e60894d62fb3dad2619ac81966a":
    "Folgaria in Trentino, on the Alpe Cimbra plateau. Gentle runs and a family feel, close to lakes Garda and Lavarone.",
  "ab7961704073ef3c88692eee6638c6622112defc":
    "Arabba in the Dolomites, a Sellaronda hub, with a cable car up Porta Vescovo and steep runs. More demanding than most Dolomite resorts.",
  "f93e740601821a663803ec50529854339b744b27":
    "Courmayeur beneath Mont Blanc on the Italian side, with the Skyway Monte Bianco cable car. Freeriding, glacier views and good Aosta Valley food.",
  "11b4273361f22eb084db41a3270d66fe1db2e7c1":
    "San Martino di Castrozza beneath the Pale di San Martino in the Dolomites, linked with Passo Rolle. Views of the Cimon della Pala and plenty of sun.",
  "c8df10ba59b2c80f2302566b5b0b9958292c8075":
    "Riserva Bianca (Limone Piemonte) in the Maritime Alps, on the Piedmont border. Sunny runs, close to the Mediterranean coast.",
  "29b30f99e12f6399919a7bbd34ab3ad948bf6ede":
    "Folgarida-Marilleva in the Val di Sole, part of Skiarea Campiglio together with Madonna di Campiglio and Pinzolo. Lots of linked runs around the Brenta.",
  "5c965369d0727ccd79ab98ae91909542a33c7fe6":
    "Claviere in the Via Lattea, right on the border with Montgenèvre. A small town with access to a large international ski area.",
  "748fee00e468b5d11016d8f9dab6e2e214ea78f5":
    "Latemar Dolomites (Obereggen, Pampeago) beneath the Latemar massif. A family resort in Dolomiti Superski, with wide runs.",
  "7563abecd5cc2164f89cd67a02eac49bf45e2365":
    "Cortina Tofane in the Dolomites, with descents beneath the Tofane group, including the Olympic Olympia delle Tofane. Good runs for intermediate and more advanced skiers.",
  "715c1aff70ef02d1fa240ac06ba41da891cf93b4":
    "Abetone in the Tuscan Apennines, the most popular resort in central Italy. Runs through forest, reachable from Florence and Bologna.",
  "f7dc751e2a702b78afc47b42214106bc336a0f97": "Artesina in the Maritime Alps, part of Mondolè Ski, in Piedmont. Sunny slopes and quick access from Turin.",
  "fe93095197fc1a4226c781072a9ce1c877bc18b2": "Aprica in the Valtellina, in Lombardy, above the Aprica pass. A quiet family resort with easy runs.",
  "3fe9a6b2c3b2fddc054259af7b561d7d91f7b9f0":
    "Madesimo and Campodolcino in the Valchiavenna, on the Swiss border. Known for the Canalone run and good freeriding.",
  "c2ef03c6a32c3c95862890abf492cd0f8c4ebfd2":
    "Bardonecchia in Piedmont, near the French border, part of the 2006 Olympics (snowboard). Lots of sun and runs up to 2,800 m.",
  "64aee63c9ac051c8e37df33f4bc3e5549876880d":
    "Paganella in Trentino, with Andalo and Fai della Paganella, above the Adige valley. Family runs with views of the Brenta Dolomites.",
  "bd7b3458f542e69b67d1aadb4d474ffe5f5aa157":
    "Sansicario in the Via Lattea, venue of the women's events at the 2006 Olympics. Runs in the Piedmont Cottian Alps, with modern lifts.",
  "7382bc3c80658564db8fc3dc0e2f8d8f7c709fe0":
    "Lagazuoi-5 Torri near Cortina, with a cable car up Lagazuoi and runs above the Cinque Torri. Traces of First World War trenches and the well-known Hidden Valley run.",
  "45625a91e8f6714ebecb456492ca9e39b1bc677b":
    "Sulden (Solda) beneath the Ortler, the highest peak in South Tyrol. High altitude, a glacier and plenty of snow.",
  "a69a57ca1f64eda684455dfe6c096108b9b5dee7": "Schnalstal (Val Senales) in South Tyrol, with a glacier near Kurzras. Skiing above 3,000 m and a long season.",
  "d45b83e0e69c153a4880dd640f9e6c00a53401a7":
    "Bormio in the Valtellina, with the Stelvio run known from the World Cup downhill and used in the 2026 Olympics. Hot springs and a medieval town.",
  "1bba0722fca7212bd8f83bb2be93a17087299287":
    "Kaunertal Glacier is a glacier resort in Tyrol, above 3,000 m. A long season and reliable snow, reached from Landeck.",
  "r-elm":
    "Family-friendly resort at the end of the Sernftal valley in canton Glarus, about 40 km of pistes between 1,020 and 2,105 m below the Kärpf massif. Uncrowded, close to the Martinsloch and the Sardona Tectonic Arena (UNESCO).",
  "r-jakobshorn":
    "Second-largest area of Davos Klosters: about 41 km of mostly wide, open pistes up to 2,568 m. Known for its snowparks; the Davos Klosters pass also covers Parsenn, Rinerhorn, Madrisa and Pischa.",
  "r-rinerhorn":
    "Quieter Davos Klosters area with about 51 km of mostly intermediate pistes (1,459–2,490 m), largely above the tree line. Long valley run and a night piste; a local favourite.",
  "h-ch-flumserberg":
    "Terraced mountains above Lake Walensee: over 150 km of trails with views of the Churfirsten. Lifts reach about 2,000 m, and a path runs along the lake right above the water.",
  "r-hoch-ybrig": "Largest ski area in canton Schwyz: about 50 km of mostly wide, intermediate pistes (1,050–1,820 m) with a snowpark.",
  "r-stoos": "About 35 km of pistes (1,300–1,935 m) on Fronalpstock and Klingenstock, wide mostly intermediate runs above Lake Lucerne.",
  "r-braunwald": "Quiet car-free resort in canton Glarus: about 32 km of pistes (1,300–1,910 m) with views of the Tödi.",
  "r-schoeneben-haideralm":
    "Sunny ski area above Lake Reschen in South Tyrol: 65 km of pistes (1,460–2,390 m), mostly easy and intermediate, with a long valley run.",
  "h-ch-scuol": "Lower Engadine around Scuol: S-charl and Uina valleys, stone-pine forest and 3,000 m peaks, close to the Swiss National Park.",
  "h-at-paznaun": "Paznaun valley between the Silvretta and Verwall ranges, with 75+ hikes and summer lifts from Ischgl.",
  "h-ch-greina-disentis": "Upper Rhine valley (Surselva): the high Greina plateau, Disentis and Piz Mundaun.",
  "h-ch-vals": "Vals valley and the Zervreila reservoir, with alpine lakes reachable on foot.",
  "h-ch-andermatt": "Urseren valley at the Gotthard, Oberalp and Furka passes: Schöllenen Gorge and the Four Springs Trail.",
  "h-ch-bergell": "Bergell (Val Bregaglia) on the Italian border: Sciora and Piz Badile granite spires and the village of Soglio.",
  "h-at-lechtal": "Lech valley in Tyrol: wild river, Lechtal and Allgäu Alps, from riverside walks to high-level ridges.",
  "h-at-tannheimer-tal": "Gentle Tyrolean valley in the Allgäu Alps with hiking on three levels.",
  "h-at-kleinwalsertal": "Kleinwalsertal: limestone plateau Gottesacker, Hoher Ifen and Großer Widderstein.",
  "h-de-nagelfluhkette": "Nagelfluh conglomerate ridge in the Allgäu; the Hochgrat–Stuiben ridge walk is the regional classic.",
  "h-ch-braunwald": "Glarnerland: Braunwald with views of the Tödi, Oberblegisee and Klöntalersee.",
  "h-ch-toggenburg": "Thur valley and the seven Churfirsten peaks: Chäserrugg ridge, Thur waterfalls and Gräppelensee.",
  "h-at-dornbirn-hohe-kugel": "Mountains above the Rhine valley and Lake Constance near Dornbirn: Karren viewpoint and Hohe Kugel (1,645 m).",
  "h-de-hegau": "Hegau volcanic cones west of Lake Constance: Hohentwiel fortress ruins and Hohenkrähen with lake and Alps views.",
  "r-klewenalp-stockhuette":
    "A sunny resort above Lake Lucerne, reached by a cable car from Beckenried, with views of the lake and the Alps. Sources disagree on slope length (about 20 to 40 km), so the kilometres are approximate.",
  "r-mythenregion":
    "Rickenbach, Ibergeregg and Haggenegg beneath the two Mythen peaks, at 1,070–1,593 m. Gentle family slopes and an easy trip from Lucerne and Zurich.",
  "h-ch-soerenberg":
    "The Entlebuch biosphere reserve with the karst Schrattenfluh massif and the Brienzer Rothorn from its western side. A quieter area close to Lucerne.",
  "h-ch-klewenalp": "Terraces above Lake Lucerne between Beckenried and Seelisberg, with views of the lake and the Uri Alps along gentle trails.",
  "h-ch-isenthal": "The Isenthal valley with the remote Uri Rotstock massif. Quieter trails on the Urnersee side.",
  "h-ch-nidwalden": "Pre-Alpine peaks above Stans and Buochs with views of Lake Lucerne. Cable cars help, but the trails are demanding.",
  "h-ch-napf": "The gentle hills of the Emmental with a lookout tower on the Napf. Easy trails and wide views, with the Alps in the distance.",
  "h-ch-muotathal": "The Muotathal valley with one of the last primeval forests in the Alps.",
  "h-ch-goescheneralp": "A high valley with a dam and the Göscheneralpsee beneath the granite peaks of the Dammastock massif.",
  "h-ch-thun":
    "The Bernese Prealps above Lake Thun: the pyramid of the Niesen, the sharp Stockhorn and the Gantrisch ridge, with views of the Bernese Alps and the lake.",
  "r-bansko": "Bulgaria's largest resort in the Pirin Mountains, with a long run down into the town and one of the longest seasons in the country.",
  "r-borovets": "Bulgaria's oldest ski resort in the Rila Mountains, with pine-forest pistes and night skiing.",
  "r-pamporovo": "A sunny, family-friendly resort in the Rhodopes with gentle forest runs.",
  "r-kopaonik": "Serbia's largest resort, on the Kopaonik plateau, with many lifts and night skiing.",
  "r-jahorina": "The largest resort in Bosnia and Herzegovina, near Sarajevo, a venue of the 1984 Winter Olympics.",
  "r-bjelasnica": "An Olympic mountain near Sarajevo with a compact but demanding set of runs.",
  "r-kolasin": "Montenegro's largest ski area, covering Kolašin 1450 and 1600.",
  "r-popova-sapka": "A high resort in the Šar Mountains, known for its freeride terrain.",
  "r-mavrovo": "A resort above Lake Mavrovo, inside the national park of the same name.",
  "r-brezovica": "A rugged resort in the Šar Mountains, prized for deep snow and off-piste terrain.",
  "r-parnassos": "Greece's largest ski centre, with the Kelaria and Fterolakka areas, close to Arachova and Delphi.",
  "r-kalavryta": "A ski centre on Mount Helmos in the Peloponnese.",
  "r-kaimaktsalan": "A high-altitude ski centre by the border with North Macedonia.",
  "r-krvavec": "A popular resort close to Ljubljana with wide Alpine views.",
  "r-kanin": "Slovenia's highest skiing, linked with Sella Nevea in Italy.",
  "r-vogel": "A cable-car resort above Lake Bohinj with a panorama of the Julian Alps.",
  "r-kranjska-gora": "Slovenia's best-known resort and a World Cup slalom host, with pistes right by the village.",
  "r-cerkno": "A small, well-kept resort in the Cerkno Hills.",
  "r-rogla": "A family resort on the Pohorje plateau, with cross-country trails too.",
  "h-kranjska-gora":
    "Slovenia's best-known resort on the way to the Vršič pass, with Lake Jasna, the Zelenci reserve and valleys beneath the walls of the Julian Alps. A good base for short walks and higher peaks.",
  "h-mojstrana":
    "A village at the mouth of the Vrata valley, the shortest approach to the north face of Triglav. The Peričnik waterfall and the valley-floor walk fill half a day, and the classic Triglav routes start from here.",
  "h-trenta":
    "A high valley at the source of the Soča in the heart of Triglav National Park, with the Mlinarica gorge and the Alpinum Juliana garden. Quieter than Bled, good for easy riverside walks and longer mountain days.",
  "h-kobarid":
    "A town on the Soča with a museum of the Isonzo front, Napoleon's bridge and the Kozjak waterfall. A good base for walks along the turquoise river and for trips to Krn.",
  "h-kamnik":
    "The Velika Planina pastoral plateau with wooden herders' huts, reached by cable car from the Kamniška Bistrica valley. Gentle walks with views of the Kamnik-Savinja Alps, with crocus fields in spring.",
  "h-logarska":
    "The glacial Logar valley (a landscape park) in the Kamnik-Savinja Alps, ringed by rock walls. Flat walks along the valley floor, the Rinka waterfall and the Okrešelj cirque above it. Entry to the valley is paid.",
  "h-golica": "A Karawanks peak famous for its May daffodil fields, with an easy approach to the hut and views of the Julian Alps. Best in late May.",
  "h-jezersko":
    "A high valley by the Austrian border beneath the northern walls of the Kamnik-Savinja Alps. A quiet walk around Lake Planšarsko or a steep climb to the Češka koča hut."
};
