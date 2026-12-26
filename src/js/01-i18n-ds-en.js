// Angielskie opisy miejsc (pole ds) dla krajów głównych; klucz = id miejsca. Build dokłada je do assets/desc-en (klucz „#id”), nie do kodu aplikacji.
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
    "Černá Hora-Pec is a resort in the Czech Giant Mountains, near Pec pod Sněžkou and close to the Polish border. One of the larger resorts in this part of the Sudetes.",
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
    "Veľká Rača on the Slovak side of the border with Poland, near Oščadnica. Several linked slopes and a lift up towards the summit.",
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
    "The Rhine valley and Lake Constance: the Pfänder above Bregenz, the Rappenloch gorge and the Karren and Hohe Kugel (1645 m) above Dornbirn. From short cable-car walks to full-day loops with views over the Rhine valley and the lake.",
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
    "A high valley by the Austrian border beneath the northern walls of the Kamnik-Savinja Alps. A quiet walk around Lake Planšarsko or a steep climb to the Češka koča hut.",
  "180faeea32aba7b22fbe1438b0a3a82f6a2a4ad8":
    "A huge linked area across Tyrol and Salzburg: Saalbach, Hinterglemm, Leogang and Fieberbrunn. Long ski circuits and lively après-ski.",
  "37ee9c6ba5b44864ba844f804938a8b815f8b717":
    "One of Austria's largest areas below the Wilder Kaiser, with Ellmau, Söll and Scheffau. Plenty of easy and intermediate runs and many mountain huts.",
  "a6e33a705cdc20bfc2dfa1e690f066bd8e1caa5b":
    "The famous high-altitude area of Tignes and Val d'Isère with the Grande Motte glacier. Reliable snow and vast off-piste terrain.",
  "0345d73f7a4bf0f49815ccb16306a3ec6371544b":
    "A broad area linking several Savoie villages, including Les Saisies and Flumet, with Mont Blanc views. Gentle terrain, good for families.",
  "f47f7e05cc676b25b6a00f77f0b86a897f03018c":
    "A high resort in the Tarentaise, part of Paradiski and linked to Les Arcs. Lots of wide blue and red runs plus glacier terrain.",
  "1eeb56a80185ff1dff644357f9f747842d0f620c":
    "The ski area of Kitzbühel and Kirchberg, known for the Streif downhill course. Long runs through meadows and forests and an elegant town.",
  "efaa82d7ae8e42868f19ed2abb8001f518a404d0":
    "A Haute-Savoie area with Flaine, Samoëns, Morillon and Les Carroz. Everything from rocky Mont Blanc viewpoints to forest descents.",
  "e587928ea763f20b3232a5069c5d2438d09b6908": "A popular family resort in Tyrol on a sunny plateau. Well-groomed pistes and plenty for children.",
  "dec537b602584db89d89ab114a619f1ae356398e":
    "A resort with several bases (Arc 1600–2000) in the Tarentaise, part of Paradiski. Long descents from the Aiguille Rouge and Mont Blanc views.",
  "1164f5d49e7b6c2d5f7ae7db3943116e7e15438e": "A sunny Isère area topped by the Pic Blanc glacier. Famous for the very long black run La Sarenne.",
  "94cb050e1e20e04e822c14216840885aea2eafcc":
    "A chain of bases along the valley next to historic Briançon. Long descents and lots of skiing among larch trees.",
  "125d02338620dc079d5d635595a099370161bf83":
    "The largest and most prestigious resort in the Spanish Pyrenees, in the Val d'Aran. Varied runs and good snow conditions.",
  "775634f8f5f5b0724ecd27d82909b2008d58f7d5":
    "A large linked area in the Maurienne valley, including La Toussuire and Le Corbier. A calmer alternative to Savoie's better-known areas.",
  "23365b5cea5dad5b58d9ffc5506ff573f96cb70b":
    "The most luxurious part of Les Trois Vallées. Superbly groomed pistes, smart hotels and a famous mountain airstrip.",
  "e13d9d82f727b3101571e54b9aeeb900a8286337":
    "The central valley of Les Trois Vallées, a great base for exploring the whole area. Traditional chalet-style architecture.",
  "3ab7375c4734163405f0f77a7c5a6afdfd600b73": "One of Europe's highest resorts, with reliable snow and a long season. Also known for its lively après-ski.",
  "97a14cedc5b0e781e9bd9857df1426b9376c7462": "A stylish Alpine town with Mont Blanc views and gentle runs through the forests.",
  "de4f884c40976fe9d18c23d0bab174c1d6b79218":
    "The largest resort in Andorra and the Pyrenees, from Pas de la Casa to Soldeu and Encamp. Lots of wide runs and duty-free shopping.",
  "0c1ee22aff92dce160be7b206226d0e3b73328b2": "The area of Valloire and Valmeinier in the Maurienne below the Galibier pass. Sunny slopes for intermediates.",
  "9d0b2c5e0fcac9deba9c727a834cac4b43a5d2c9": "Vars and Risoul in the Southern Alps. Sunny skiing among larches; Vars is known for its speed skiing track.",
  "f5fcc0e543cfb0e4d50280c286081c27d975697f":
    "An area linking Valmorel and Saint-François-Longchamp over the Col de la Madeleine. Family atmosphere and Mont Blanc views.",
  "bbbfaa27816f58cfdfecc5b692b0ee59dde891f5": "A spread-out area above Zell am Ziller reaching Gerlos and Königsleiten. Plenty of wide red runs.",
  "075db540453d13b0e660135085f40523940b95ba": "A high, family-friendly resort in Les Trois Vallées with much ski-in, ski-out lodging.",
  "c5107fc2eb3f59b23211a3251a229b06d36f765c": "Exclusive villages on the Arlberg, part of Ski Arlberg. Heavy snowfall and the famous Weisser Ring circuit.",
  "0e7ba1fd10a2afbc6e188d1f9936f843cc665583": "The area above Mayrhofen in the Zillertal, known for the steep Harakiri run and its snowpark.",
  "0476a1aa89a08fae0039137271c0f9dd37b5d96f": "A resort with glacier skiing and access toward La Grave. A big vertical drop and lively après-ski.",
  "5ee4bbf3ab3be8e91b05b56e05180dd4ee735335": "Spain's southernmost major resort, near Granada. Lots of sun and, on clear days, views to the Mediterranean.",
  "78e5f98d8527df7216b08962f372659abcd4f711":
    "A well-known Tyrolean resort with two glaciers and three peaks with viewing platforms. A World Cup opener venue with strong après-ski.",
  "0f46917975b8dab5e541edf6469105c3c091ec22": "A popular resort in the Aragonese Pyrenees, in the Tena valley. Wide pistes and a lively après scene.",
  "e61adbd637839187e907618f82887995b324f482": "A large area in the Montafon valley between Gaschurn and St. Gallenkirch. Varied runs and good off-piste.",
  "66e672470add74c3e6a2bd8d4c1bb07cc4721728": "A cradle of Alpine skiing and part of Ski Arlberg. Demanding runs, great freeride and famous après-ski.",
  "9cb83fdd2a49011eec76e3d1bbc2af8f582888a9": "A Haute-Savoie village in the Aravis range with real village life. Several mountain sectors and varied runs.",
  "05ec7627488328fb30e0d502b021045a348af622": "A resort in the upper Verdon valley, part of Espace Lumière. Sunny Southern Alps slopes.",
  "b2d026c49e73f7b49e043de835baa5622adc2e47": "Part of the Franco-Swiss Portes du Soleil. Tree-lined runs, family atmosphere and close to Geneva.",
  "60bf2e0677cb20240633a22d4f82730130629872": "The Stubai Glacier, Austria's largest glacier ski area, with a long season from autumn to late spring.",
  "4236aff4e09a8a34af56ec12b7c0085e579204db": "A resort in the Ubaye valley linked with Val d'Allos in Espace Lumière. Lots of sun and larch forests.",
  "de350ad7968df87ff7ca6ef38f27963ca0c2ec2a": "A resort by Lanslebourg and Lanslevillard next to the Vanoise park. A long gentle run and a quiet atmosphere.",
  "b28af962323890eb2dc4f2705ed7b6893d894add": "A high pass resort in Salzburg known for reliable snow. The runs form a circuit around the village.",
  "aa87548d9445d366123e7ef7aee40af9d4a78dff": "The Combloux and La Giettaz side of the Megève area, with some of the finest Mont Blanc views.",
  "31ba9e7c28dd9574c86fa6e4c0ead48553e45ba7": "A ski circuit around Maria Alm, Dienten and Mühlbach below the Hochkönig. Many huts and the Königstour loop.",
  "99cef648d8c6f7231b60448092fb29de26069d0f": "A Zillertal area linking Kaltenbach and Hochfügen. Modern lifts, wide pistes and freeride terrain.",
  "f83cb97ace9308e949a7638a1922ba589f5cc40d": "A Bregenzerwald area linking Damüls and Mellau, known for heavy snowfall.",
  "8ebbe708c3f7b24aac9cd9d3293dc3b53d405f92": "The most popular part of the Gastein valley: Schlossalm, Angertal and Stubnerkogel. Thermal baths after skiing.",
  "1a132aee8f40c3ea1e676d4c270d212e1f991dc4": "A Pyrenean resort in the Aure valley with a historic village and thermal spa.",
  "8e5dbdde0808be45e5e47253e905635c9f867c3b": "An area in the Dévoluy massif with SuperDévoluy and La Joue du Loup. Family-friendly and good value.",
  "4ae8be1df66f9e30fd3ba0b03cd191cda44665bc": "The linked Alpbach and Wildschönau valleys in Tyrol. Pretty villages and gentle scenic runs.",
  "df2bd5abc7c60af896261373af4d7b9d6085e5bf": "A sunny area above Neukirchen and Bramberg with a long valley run and High Tauern views.",
  "b0a93ffd62df6dae4750a71875f77e24250d4169": "A Carinthian resort in the forested Nockberge, known for thermal baths and gentle runs.",
  "f94a892361e284e65c670fa761f010ba207ff189": "A high resort at the head of the Ötztal, dubbed the diamond of the Alps. Reliable snow and a refined feel.",
  "a52b30a524e35adb64e78425a0a8e62dad0f0006": "Two mountains above Schladming, home of the World Cup night slalom.",
  "1b306639a276ae1103bb8f7f682db30d717d65be": "A resort near Aneto, the highest Pyrenean peak, by the Benasque valley.",
  "46e449b1b9a7bcdaf078066b4aee6b3fabd1fb32": "A resort in the Tinée valley of the Maritime Alps with a stone village. Sunny slopes within reach of Nice.",
  "6ecf3eac97891cee8e38aa2e836e878db6ebe5a3": "The mountain above Zell am See, with lake views and steep runs down to the valley.",
  "8af93a64c41b59fca4705d30c106ef29fb24e042": "A traditional village in the Aravis range, known for reblochon cheese and a family atmosphere.",
  "870daba91bf45e41f76102b45565876b61861a50": "A Massif Central resort on the volcanic slopes of Auvergne.",
  "10f2ef5a778b65fdea26f0662b08e83c8b979356": "A quiet village at the foot of Mont Blanc with plenty of natural snow and runs over toward Hauteluce.",
  "92676053fdc889afa65b91206f5158532b3fafcc": "A Vercors resort near Grenoble with forest and plateau runs. Good for families.",
  "c349bb235a74def4c527ddf3fdb200ce99c18fe2": "An area in the Belledonne range near Grenoble, with Prapoutel, Pipay and Le Pleynet.",
  "6a9f3afdd5d590a14770fdb7a8e90c6285b18035": "A high resort near the Italian border with lots of sun and good snow for the south.",
  "ac19567d24dc4579c52d9eeef24309e3665dfa89": "A Tyrolean pair: family-friendly Hochoetz and high, snowy Kühtai.",
  "4d9c0191491227da58bc418ee8633c62485f29c8": "The largest area in the French Pyrenees, linking La Mongie and Barèges over the Tourmalet pass.",
  "fc29dc943652ee283066ab19aa9eb0a74e5ef8e9": "A wooded resort in the Maritime Alps, popular with people from the Riviera.",
  "d42aa81cb4e1cba7f24c0f4f19a158df01fe6086": "A sunny resort above Lake Serre-Ponçon with tree-lined runs and views.",
  "0e32d9bd72195acaa33ba6c2d18ba4ad1562a055": "Small resorts in the Ubaye valley near Barcelonnette. Sunny and family-friendly.",
  "723611e5c6bd7d52526c22a4eb1040eb82a0b759": "An area on the Salzburg–Carinthia border with several access points and wide pistes.",
  "fc89413ef26e4479473070112eb1e72e15b3d23f": "Linked Grossarl and Dorfgastein, with well-kept pistes and many huts.",
  "03fcc0299c9030bf81bf077f9a94ee0b327040d9": "A resort in Catalan Cerdanya linked with La Molina. Tree-lined runs and night skiing.",
  "13e89a4b35899c5870e686d3481b0c3f25892320": "A resort above Grenoble that hosted the alpine events of the 1968 Olympics.",
  "cb17ba3f010488194237ab23a00c94f211bf46da": "A Pyrenean resort above the spa town of Ax-les-Thermes with its hot springs.",
  "3669872cd370e40a419797142ee6045858777407": "A quiet East Tyrol resort below the Grossglockner.",
  "293ceddf2ced898a483558519740f4f0dee9225f": "A high resort in the Champsaur next to the Écrins park. Sunny and family-friendly.",
  "fd2502303c53c45c2a6c5dd332f5105bb3c95179": "A year-round glacier at the head of the Zillertal, open for skiing in summer too.",
  "29248afecbb89253d31145bb08025956c1bfb71a": "Snowy Arlberg villages, part of Ski Arlberg. Among the snowiest places in the Alps.",
  "6eebeff16c8b480fc1335c8bed596286706cb776": "One of Spain's oldest ski resorts, in the Catalan Pyrenees.",
  "17a2aed27cfa6b593c5df9770900555623db6adf": "A small Haute-Savoie area with Mont Blanc views and gentle terrain.",
  "bc0361849d0e6e33ef5d9cd035522200a3125df1": "The Kitzsteinhorn glacier and family-friendly Maiskogel above Kaprun. A long season and High Tauern panoramas.",
  "38b6ee8843fc22a5b81e90354754e0a7f8312db9": "A resort in the Cantal mountains below the Plomb du Cantal, in the volcanic Massif Central.",
  "a3f181286a5893208aa7d7b7d1704bb923673003": "A quiet Maurienne resort with slopeside lodging.",
  "8209eb8445fb31f73b7de8b2a3c022ea8d2cdf3b": "A Vorarlberg area above Brand and Bürserberg with Rätikon views.",
  "71c073dc36516a01f114c98708db04e208feafd1": "Part of Snow Space Salzburg, with wide pistes and easy access.",
  "851128bb56a54648e73d41ecdaca409350648f33": "A Pyrenean resort between the Louron and Larboust valleys with scenic runs.",
  "abd8fc58a269e575731226a78d77a13b2e38a673": "A small resort on the edge of the Écrins park with forest runs.",
  "c2fba992cc1711880d5f8d8ffa661f71eab950cf": "Sunny slopes above Chamonix with some of the best views of the Mont Blanc massif.",
  "c85b6de868247191eb8068ee3e485ab9df0dbfee": "A Styrian resort near Murau, known for snowboard and freestyle events.",
  "5ecb06388006e4740e7ce8234e26d036ce85edb7": "An Andorran resort in the La Massana valley, with a large snowpark and views of Coma Pedrosa.",
  "7346bb5d22b8259e978183dc0a4b375a3351ac90": "Part of Snow Space Salzburg, with family runs above the town of Wagrain.",
  "54b7a2ec9a61d19cd3a9431ddc23cc9ad5fc306e": "An area around Gosau, Russbach and Annaberg with Dachstein views.",
  "6d73101c0c82f1695199dfb0d9f3a2aa16b8b133": "Villages in the Beaufortain, home of Beaufort cheese. Authentic atmosphere and good freeride.",
  "4d065e674fc26a1c1142f9449bee9528e741468b": "Areas just outside Innsbruck; Axamer Lizum hosted Olympic events.",
  "c1bb41346278aa404c3e62769608553e1d22d149": "A Salzburg resort known for women's World Cup races.",
  "fa473fa12ab6059b9e93af8498afa0efdea2cff6": "Skiing above Garmisch-Partenkirchen with the famous Kandahar downhill and Zugspitze views.",
  "337c8cd2d65a8c5457b0ed96d99891837d17af68": "A family-friendly, snowy area on the Tyrol–Bavaria border.",
  "2c18b6812e9d8dc10b1d843bbf1b23f68ed30ff4": "A Carinthian mountain above Lake Ossiach with wide panoramas.",
  "8a5063e32476ab3ab529dd524a0debe563e08f28": "An area linking Oberstdorf and the Kleinwalsertal across the German–Austrian border.",
  "43f7d8df941a946e395669e6f8873afa581c9851": "A small Isère resort near Grenoble, valued for freeride.",
  "fb20868f99b43dbfe8cf7195c47619680ac21f37": "A quiet resort in the Paznaun valley near Ischgl.",
  "3150d08706183824af7f70226eaa2222400b8a64": "A high, quiet Maurienne resort near the Italian border.",
  "ea9dfe26da36c33e8cf007b22b628c153ac69ab4": "Tree-lined runs facing Mont Blanc, with the famous Verte downhill course at Les Houches.",
  "9159a8a28bc8accd268e8eeb330ae53c379b1391": "A scenic Bregenzerwald area above Au and Schoppernau.",
  "4a30e21219abb7c297eea39860578ad22572d0eb": "One of France's sunniest resorts, in the Cerdagne.",
  "b0bddc47ef4ca3986252ef0f2a22daa242427f15": "An Upper Austrian resort that has hosted World Cup races.",
  "cb461faaed3fbddd289cb3d86c6d8a7bbb4649bd": "Slopes right above Maribor, known for the Golden Fox women's World Cup.",
  "a2fed1f3149f7c9e4f9ccaac4b8e29f0bfccd632": "A family resort in the Capcir with forest runs and lake views.",
  "98392622932b17cf8ecfbcdb9ccfef413473fc77": "A snowy Styrian resort in the Salzkammergut with gentle plateaus.",
  "52c9c35a9f63939f43b957b39196aa77ec0013c7": "A Catalan Pyrenees resort by the Boí valley with its UNESCO-listed Romanesque churches.",
  "7e2b2e2ae39a8764945229ed9d6314ee6d0aae47": "A small resort in the Aragonese Pyrenees near the French border.",
  "f3b4e79c767462bfb7b253fd94d2840cc52d7e1a": "A scenic family area above Jerzens in the Pitztal.",
  "7bbe4370de755694437795af4d89234c73ed73d4": "Slopes above St Johann by the Kitzbüheler Horn, facing the Wilder Kaiser.",
  "75013e890fb113df12278e9402b86cb3d0d8dd84": "A high plateau in the Nockberge with slopeside lodging.",
  "304d72fa57c50cd759b4ebeff3e48dbee4789b17": "A historic resort by the Somport pass, one of Spain's first.",
  "e803e6b7f511dd24e94cbe8882324020e9cc013f": "A high resort in the Aure valley, valued for freestyle and freeride.",
  "f1ae030e9b17ac258bb0eb30a0f769106518dfcd": "One of Austria's highest ski areas, on the glacier at the head of the Pitztal.",
  "94a0f07cbc6591aa34fe575a16264667d2821934": "A freeride area on the Krippenstein above Obertraun, with a long valley descent and Lake Hallstatt views.",
  "3ab1f00071a8139f49182b9e7e68ecd37c35ecfc": "A Klostertal area known for natural snow and ski touring routes.",
  "21def33c68a75c001d3342fc3e711e0f1e997637": "Quiet, snowy skiing in the Kleinwalsertal below the Widderstein.",
  "59daf3cc15cc3c231203bce41e59f1258093568a": "A resort above the spa town of Bagnères-de-Luchon, reached by gondola from town.",
  "756e0502aecee6a9d48efb3419be7efaac92341d": "An authentic Maurienne village, quiet and family-friendly.",
  "r-whistler-blackcomb": "Canada's largest resort: two mountains linked by the Peak 2 Peak gondola. A 2010 Olympic venue.",
  "r-revelstoke-mountain-resort": "A resort with one of North America's biggest vertical drops and deep powder.",
  "r-lake-louise": "A scenic resort in Banff National Park with sweeping Rockies views.",
  "r-sunshine-village": "A high resort in Banff National Park with a long season and lots of natural snow.",
  "r-kicking-horse": "Steep, challenging terrain above Golden, a favourite of experts.",
  "r-fernie-alpine-resort": "A resort known for deep powder and big bowls below rocky cliffs.",
  "r-panorama-mountain-resort": "A quiet Columbia Valley resort with a big vertical drop.",
  "r-big-white": "A family resort above Kelowna with slopeside lodging and dry powder.",
  "r-sun-peaks": "A large three-mountain resort near Kamloops with a slopeside village.",
  "r-silverstar": "A colourful slopeside village above Vernon, great for families.",
  "r-red-mountain": "A laid-back Rossland resort with serious steep terrain.",
  "r-marmot-basin": "A high, uncrowded resort in Jasper National Park.",
  "r-castle-mountain": "A rugged southern Alberta resort, prized for steeps and powder.",
  "r-mount-washington": "A Vancouver Island resort with heavy snowfall and ocean views.",
  "r-mont-tremblant": "Quebec's best-known resort, with a colourful European-style village.",
  "r-mont-sainte-anne": "A mountain near Quebec City overlooking the St. Lawrence River.",
  "r-le-massif-de-charlevoix": "Runs dropping almost to the shore of the St. Lawrence in Charlevoix.",
  "r-vail": "One of the largest and most famous US resorts, known for its Back Bowls.",
  "r-beaver-creek": "An upscale resort near Vail with fine grooming and the Birds of Prey downhill.",
  "r-breckenridge": "A very popular resort with a historic mining town and high peaks.",
  "r-keystone": "A resort within reach of Denver, known for a long season and night skiing.",
  "r-copper-mountain": "A mountain whose terrain is naturally divided by ability level.",
  "r-winter-park": "One of Colorado's oldest resorts, famous for the moguls of Mary Jane.",
  "r-steamboat": "A resort by a cowboy town, famed for light powder and aspen glades.",
  "r-aspen-snowmass": "Four mountains around Aspen and Snowmass, from family runs to extreme lines. A glamorous town.",
  "r-telluride": "A spectacular San Juan Mountains resort above a historic town.",
  "r-crested-butte": "Known for steep, wild terrain and a charming old town.",
  "r-purgatory": "A family resort in southwestern Colorado near Durango.",
  "r-arapahoe-basin": "A very high resort by the Continental Divide with one of the longest US seasons.",
  "r-loveland": "A high, unpretentious area by the Eisenhower Tunnel, close to Denver.",
  "r-park-city-mountain": "One of the largest ski areas in the US, next to historic Park City.",
  "r-deer-valley": "An elegant skiers-only resort with meticulous grooming.",
  "r-alta": "A legendary skiers-only mountain famous for deep powder.",
  "r-snowbird": "A steep Little Cottonwood Canyon resort with an aerial tram and huge snowfall.",
  "r-brighton": "A family resort in Big Cottonwood Canyon with night skiing.",
  "r-solitude": "A quiet, uncrowded resort in Big Cottonwood Canyon.",
  "r-snowbasin": "The venue of the 2002 Olympic downhill races.",
  "r-powder-mountain": "A vast, uncrowded mountain above the Ogden Valley.",
  "r-mammoth-mountain": "A big resort on a volcano in the Sierra Nevada with a very long season.",
  "r-palisades-tahoe": "Host of the 1960 Olympics near Lake Tahoe, with steep terrain.",
  "r-heavenly": "A resort straddling California and Nevada with Lake Tahoe views.",
  "r-northstar": "A family resort near Truckee with well-groomed runs.",
  "r-kirkwood": "A remote Sierra Nevada resort with heavy snow and steep terrain.",
  "r-sugar-bowl": "A historic resort on Donner Summit known for heavy snowfall.",
  "r-mt-rose": "A high-elevation resort just above Reno.",
  "r-jackson-hole": "A legendary resort below the Tetons, known for steeps and Corbet's Couloir.",
  "r-grand-targhee": "A powder-rich resort on the west side of the Tetons.",
  "r-big-sky": "One of the biggest ski areas in the US, below Lone Peak.",
  "r-whitefish-mountain": "A resort near Glacier National Park, known for snow-caked trees and views.",
  "r-bridger-bowl": "A community-run mountain near Bozeman with steep terrain.",
  "r-sun-valley": "America's first destination ski resort, home of the world's first chairlifts.",
  "r-schweitzer": "A northern Idaho resort overlooking Lake Pend Oreille.",
  "r-taos-ski-valley": "A steep New Mexico resort with an Alpine feel.",
  "r-crystal-mountain": "Washington's largest ski area, with Mount Rainier views.",
  "r-stevens-pass": "A Cascade Mountains resort within reach of Seattle, with night skiing.",
  "r-mt-bachelor": "Skiing on the flanks of an Oregon volcano with a long season.",
  "r-killington": "The largest ski resort in the eastern US.",
  "r-stowe": "A classic Vermont resort below Mount Mansfield.",
  "r-sugarbush": "A Vermont resort with varied and often steep terrain.",
  "r-jay-peak": "A resort near the Canadian border with Vermont's heaviest snowfall.",
  "r-okemo": "A Vermont family resort with wide groomed runs.",
  "r-sunday-river": "A large Maine resort spread across several neighbouring peaks.",
  "r-sugarloaf": "A Maine mountain with one of the biggest verticals in the East.",
  "r-niseko-united": "Japan's famous Hokkaido resort with exceptionally light powder and views of Mount Yotei.",
  "r-rusutsu": "A Hokkaido resort with powder and tree skiing.",
  "r-hakuba-valley": "A valley of many resorts below the Japanese Alps and a 1998 Olympic venue.",
  "r-nozawa-onsen": "A traditional village with free onsen baths and plenty of snow.",
  "r-shiga-kogen": "A sprawling network of linked slopes in the Nagano mountains.",
  "r-myoko-kogen": "A very snowy Niigata region with hot springs.",
  "r-zao-onsen": "Skiing and onsen in Yamagata, famous for its snow monster trees.",
  "3ca9c1a3c449f1c43d3f1c0ba534fb209cfb4744": "A ski area in the Beskid Sądecki near Piwniczna.",
  "161af806174f0b47264e8ab3b486381ce7ccc27a": "A ski station in Wańkowa, in the foothills before the Bieszczady.",
  "96ed0d07c7871a5ae3497bcc54200aeeb0145194": "A ski area in Brenna in the Silesian Beskids.",
  "fc998739ed2c48543bc8284695c0693ccc61b868": "A ski station in Tylicz near Krynica, popular with families.",
  "83d458d3188f89accd91adef57fbd823aa207aec": "A ski area in Jurgów in Spisz with views of the Tatras.",
  "3f62a4472b4a45fc5ad3dc311b10d683fd61d407": "Slopes on Soszów in Wisła, by the Czech border.",
  "860d34a5ea17a7e0b324f88655cfdc60e0073ee9": "A ski station in Zwardoń in the Żywiec Beskids.",
  "807c6be6487a3de1772fc68b040f5f15e29fcb98": "Skiing on Czantoria in Ustroń, served by a chairlift.",
  "eb05b27f907875899da82bdcabd8edf2137c7947": "Slopes in Kluszkowce above Lake Czorsztyn, with Tatra and Pieniny views.",
  "4807a4425c3f438dc4da50419cbbc68469e21432": "A ski area in Dziwiszów near Jelenia Góra.",
  "ce273b664dc1a8d6441c5079d75259228cbfc308": "A ski station on Ochodzita in Koniaków with wide Beskid panoramas.",
  "43358fa4b8818a4de371826e981729555dcc10ed": "Slopes on Szymoszkowa glade in Zakopane facing Giewont.",
  "fcab541e546bf8244bbafaf258a6814917163643": "A Zakopane slope at Harenda with Tatra views.",
  "becbf9734a98a470f57c88967441e93307d03f03": "A ski station in Chrzanów in the Lublin region.",
  "0c1cd0f160b107cc5bab55eae739e51bf652c533": "A small ski area in Małe Ciche with views of the Tatras.",
  "ed9e4452c5740687c5539782a61561efff85c532": "Palenica above Szczawnica, with a chairlift and Pieniny views.",
  "715acbf05aeaf98f0bc89296f2a9794b36e546e5": "The Nowa Osada ski area in Wisła, Silesian Beskids.",
  "3b300a87b85a337b744583962124af3b3005cbd6": "Kiczera ski station in Puławy near Rymanów, in the Low Beskids.",
  "71f4ff0c2f92da18605b413e3c0d6b8988cfbc6c": "A ski area in Jugów in the Owl Mountains.",
  "3149c25828d240e992e952b8c9b3825fcc806664": "The highest peak of the Ore Mountains, a leading Czech area near Germany's Fichtelberg.",
  "fd0973862224f6a4547a3b1004a3d077d054894d": "A family resort above the Lipno reservoir in Šumava.",
  "fdde63df354d35f9126d77531c2a461ecc0a87ea": "Slopes in Rokytnice nad Jizerou in the Giant Mountains.",
  "cf1b36f38c04f18230a3d5696381f723b74ef0f2": "A ski area near Vrchlabí at the gateway to the Giant Mountains.",
  "9b64953f69f0fe1346283a9c8302d785d8f0507a": "A Jeseníky resort near Kouty nad Desnou with long runs.",
  "7883927c9cc1e7ab9a35bd0788e11be75f9408b3": "A ski area on Plešivec in the Ore Mountains.",
  "eeda5df3ac6cb3b03fd76bac45c559bf83944478": "The mountain above Liberec, crowned by the famous Ještěd tower.",
  "c6e9f916d92c1876ca25fa9e2399821dca6c5afa": "Skiing below Praděd in Karlov, Jeseníky.",
  "5bf4f34b3007d37ce0ad73ea6f1f05d41a2ce939": "A popular family resort below Králický Sněžník, also known for its Sky Walk.",
  "cbeecb531ae4e18ad9a4a1705fb60cac636d8929": "A ski area where the Giant and Jizera Mountains meet.",
  "4abe63a4eb129ea31ab0ac94e42ce947fe2ba536": "Slopes on Buková hora in Čenkovice, Orlické Mountains.",
  "b22edb9f8ee4a5bdf8c204a16a4f2b558369b92e": "A ski area in Černý Důl in the Giant Mountains.",
  "a11638a35d7263b64c78cd751dec3dfed416c0be": "Skiing below Šerák in Ramzová, Jeseníky.",
  "231385ef4acc9ba326452c823adaa7a760057b9e": "Slopes of Tanvaldský Špičák in the Jizera Mountains.",
  "56299ed781586d02c3281c6516bb08990cbeab6c": "A well-known Šumava resort at Železná Ruda.",
  "a1124f8385a01ceca62d484794f4d8e787871661": "Slopes of Čertova hora in Harrachov, close to the Polish border.",
  "a084d8d1f35c67ce95d5361a0096dbb2066cad28": "A ski area on Bouřňák in the Ore Mountains.",
  "a64c95255d75665f256913db66cfd79aceac1f3b": "A high Giant Mountains village by the Polish border.",
  "0c7d3f87c8a4ecc2c21d23dba82276cc52053b01": "Local slopes on Kněžický vrch in Vrchlabí.",
  "65639c104b9c404737a2f134a65d8ba05dc5da7e": "Kohútka ski area in the Javorníky, by the Slovak border.",
  "67cdfa460b5607b7f0f04a84af1df6b44092471b": "Slopes in Hynčice pod Sušinou in the Sněžník massif.",
  "7c30d2ca650ce320b8a8b4ad469db040d43cd62a": "Vranča ski area in Nový Hrozenkov, Moravian Wallachia.",
  "89b4a33b6de1b1d1037ddf08ad9fe7f6563a4f97": "A family ski area in Bílá, Moravian-Silesian Beskids.",
  "83d9c4a0d1f14698ed8f60bd973c95063e7c2bae": "One of Slovakia's best-known resorts, in the Malá Fatra near Terchová.",
  "44d3b4d6e4b7cb98aa0d03b514ca50e34e5e9fa6": "A ski area on Kubínska hoľa above Dolný Kubín.",
  "2bc95e684bce1429f167d4ce27e2f3710db9f262": "High Tatras slopes below Lomnický štít overlooking Spiš.",
  "1c33ac98a543aab03579e82596d54d48afac11ce": "A popular resort where the Low Tatras meet the Veľká Fatra.",
  "a843f58a735d643ed5d24b61efcf3098bcfc9287": "A resort near Ždiar below the Belianske Tatras, with a treetop walk.",
  "e8a127aa0d3bba1fe9a8ce0855b3e30e0aafa403": "Šachtičky slopes above Špania Dolina near Banská Bystrica.",
  "bd905b959df8f3f7313332724f550e404b46828e": "Malinô Brdo ski area above Ružomberok.",
  "4488dbbe079f429d6f24cf5836c1f553ce78cca1": "A ski station in Oravská Lesná, a village known for heavy snow.",
  "316fe70da4be7bfa21785e396bec79a7a1dc5b00": "Lysá ski area in the Javorníky hills.",
  "d65c2bd951eba6334b452e1c800a7ce0399432c7": "Skiing above Štrbské Pleso in the High Tatras.",
  "cbd3615c46d0c7531169521b3b8920605cc2fbd2": "Martinské hole slopes above Martin in the Malá Fatra.",
  "72ad3be862783447367fc10368ef6a856af1b791": "A ski area in Oravice with thermal pools nearby.",
  "aabb80ee1b079806d95cb7e301c6adf47645c6d0": "A family ski park in Oravský Podzámok, near Orava Castle.",
  "4e41327190b4def62336df2d3b993f86072f2494": "A ski area in Telgárt below Kráľova hoľa.",
  "07fc6c6fbd8d27b156042235b0d7a1da845afe1b": "Slopes in Zuberec, at the gateway to the Western Tatras.",
  "47fb25ad1bce05dac4af23e221496d6365e1e961": "A ski area in Makov in the Javorníky, near the Czech border.",
  "20dfb3efb2b0603f04fd8f610daa6cdc118f92f9": "A ski station in Jasenská dolina, Low Tatras.",
  "a08849ba6056aa2458967a9c1973530a7de68ae3": "A ski area on the Fačkovské sedlo pass near the Rajecká valley.",
  "d5689baa962cbd57fdc73f3724c113ee4864f3d8": "High slopes in the Roháče, Western Tatras.",
  "6d5ed079d0f2f0bffa48cee154db4ea730492f21": "A ski area in Valčianska dolina near Martin.",
  "81c4b13631b3589e6c5213937e381b192e6e961b": "Čertov slopes in the Javorníky near Lazy pod Makytou.",
  "7713563441513912df18a40372d4e498063142e7":
    "Family ski area in Brenna Leśnica on the slopes of Świniorka: chairlift, T-bar, floodlit runs and a kids' zone with snowtubing.",
  "h-de-wutach":
    "A deep, wild gorge on the edge of the Black Forest: rock walls, waterfalls and narrow paths. Slippery after rain; check that the trails are open.",
  "h-ch-schnebelhorn": "Steep wooded ridges of the Zurich Oberland with the highest summit of the canton. Views of the Säntis and the Alps.",
  "h-de-obere-donau": "The Danube breakthrough in the Swabian Jura: white limestone cliffs, ruins and viewpoints high above the river.",
  "h-at-ehrwald":
    "A village at the foot of the Zugspitze in the Tyrolean Zugspitz Arena: the lakes Seebensee and Drachensee, the Coburger Hütte and routes up Germany's highest peak from the Austrian side.",
  "h-at-seefeld-leutasch":
    "The Seefeld plateau with gorges, moorland and alpine pastures in Leutasch, between the Karwendel, the Wetterstein and the Mieming range.",
  "h-at-pitztal": "A long, high valley in the Ötztal Alps: the Rifflsee, huts beneath the glaciers and three-thousanders led by the Wildspitze.",
  "h-at-kals": "A village at the foot of the Großglockner in the Hohe Tauern National Park: the Dabaklamm gorge, the Dorfertal valley and the Dorfer See.",
  "h-at-defereggen-virgental": "Wild East Tyrolean valleys in the Hohe Tauern National Park: lakes, the Lasörling group and views of the Venediger glaciers.",
  "h-at-dobratsch": "Carinthia's oldest nature park above Villach, with the largest landslide area in the Eastern Alps and a wide panorama.",
  "h-at-nassfeld": "The Nassfeld pass on the Italian border: gorges, the Pressegger See and the Carnic High Trail along the border ridge.",
  "h-at-saalfelden-saalbach": "The Saalach valley with the Steinernes Meer, the Leogang Steinberge and the grassy ridges above Saalbach-Hinterglemm.",
  "h-at-hochkonig": "A limestone massif above Maria Alm, Dienten and Mühlbach, with alpine huts, lakes and the Königsweg loop around the mountain.",
  "h-at-filzmoos": "A village beneath the sharp walls of the Gosaukamm and the Bischofsmütze, where SalzburgerLand meets Styria.",
  "h-at-kleinarl": "A quiet valley in the Radstadt Tauern with the Tappenkarsee in a glacial cirque.",
  "h-at-totes-gebirge": "A vast karst plateau with the lakes Almsee, Wildensee and Steirersee and the walls of the Schermberg and the Großer Priel.",
  "h-at-hochschwab": "Styria's first Alps as seen from Vienna: the Hochschwab, the Reichenstein and Wildalpen.",
  "h-at-otscher": "A Lower Austrian icon: the Ötscher mountain, the Tormäuer gorges and alpine huts with views of the Hochschwab and the Dürrenstein.",
  "h-at-ramsau-dachstein": "A sunny terrace beneath the Dachstein south face with five huts in one day and the Spiegelsee.",
  "h-at-fieberbrunn": "The Pillerseetal valley with the Wildseeloder peak, the Wildsee lake and a hut on the ridge above Fieberbrunn.",
  "h-at-schwaz-tuxer": "The green ridges of the Tux Alps above the Inn valley, with the classic hike up the Kellerjoch.",
  "h-si-pohorje": "A forested range above Maribor with peat bogs, small lakes and the Šumik waterfall.",
  "h-si-skocjan": "A karst region in western Slovenia with the UNESCO-listed Škocjan Caves.",
  "h-no-bremanger": "The island of Bremangerlandet with Hornelen, one of Europe's highest sea cliffs.",
  "h-no-gaustatoppen": "The highest summit in Telemark, visible from a large part of southern Norway.",
  "h-no-stetind": "A granite peak above the Tysfjord, chosen as Norway's national mountain.",
  "h-nz-heaphy": "Kahurangi National Park with the Heaphy Track, the longest Great Walk done on foot.",
  "h-nz-waikaremoana": "A mountain lake in Te Urewera on the North Island with a Great Walk around its shore.",
  "h-nz-marlborough": "A maze of sounds in the north of the South Island with the Queen Charlotte Track.",
  "h-nz-hump-ridge": "The south coast of Fiordland with a track between the sea and the ridge.",
  "h-ca-robson": "The highest peak of the Canadian Rockies and a lake where glaciers calve into the water.",
  "h-ca-kootenay": "Kootenay National Park with the multi-day Rockwall Trail beneath a limestone wall.",
  "h-ca-killarney": "A provincial park on Georgian Bay with white quartzite ridges and lakes.",
  "h-ca-fundy": "The Bay of Fundy with some of the world's largest tides, cliffs and forest.",
  "h-us-katahdin": "Maine's highest mountain and the northern end of the Appalachian Trail.",
  "h-us-timpanogos": "A peak above Utah Valley with a rock glacier and flower meadows.",
  "h-is-east": "The Egilsstaðir region with a tall waterfall and a canyon of basalt columns.",
  "h-nz-northland-coast": "The Northland coast with ridge and cliff tracks above the Pacific, from Whangārei Heads to Cape Brett.",
  "h-kg-issyk-kul-north": "The north shore of Issyk-Kul with the Grigorievskoe and Semenovskoe gorges and the petroglyphs at Cholpon-Ata.",
  "h-kg-kochkor": "The village of Kochkor as a base for lakes, summer pastures and the red canyons southwest of Issyk-Kul.",
  "h-kg-osh": "Kyrgyzstan's southern capital with the sacred Sulayman-Too mountain, a UNESCO site.",
  "h-no-hjorundfjord": "A narrow fjord in the middle of the Sunnmøre Alps, known for pyramid-shaped peaks rising straight from the water.",
  "h-no-trollheimen": "A mountain region in central Norway with loops between DNT huts and open views of alpine peaks.",
  "h-no-lyngen": "The sharp, glaciated peaks of the Lyngen peninsula east of Tromsø, with narrow fjords and valleys by the sea.",
  "h-no-okstindan": "The Okstindan massif south of Mo i Rana with the highest mountain in northern Norway.",
  "h-no-vesteralen": "The archipelago north of the Lofoten with a wild coastline, fjords and peaks above the sea.",
  "h-is-borgarfjordur-eystri": "A small village in east Iceland, the centre of the Víknaslóðir trail network and a place to see puffins.",
  "h-is-seydisfjordur": "An arty fjord town where Iceland's only passenger ferry from Europe arrives.",
  "h-is-hraunfossar": "Waterfalls streaming from beneath a lava field into the Hvítá river in west Iceland.",
  "h-is-thjorsardalur": "The Þjórsárdalur valley with one of Iceland's tallest waterfalls and the sheltered Gjáin ravine.",
  "h-it-merano": "A spa town with a palm-lined promenade, old irrigation channels (Waalwege) above it, and the Dolomites and Ötztal Alps beyond.",
  "h-it-giau": "One of the most beautiful passes in the Dolomites, with a view of Ra Gusela and the open Mondeval plateau.",
  "h-it-plose": "A town with a large monastery and the panoramic Plose massif, with views of the Dolomites and Zillertal Alps.",
  "h-it-friuli": "The wild, quiet part of the Dolomites inside a regional park, with raw walls and lonely valleys.",
  "h-it-valmalenco": "An alpine valley with the Bernina glaciers, where high-mountain tours begin, plus the narrow Orobie valleys.",
  "h-it-pasubio": "The mountains around Pasubio, with First World War tunnels, and the Lessinia plateau with its natural rock bridge.",
  "h-it-ayas": "A high valley below Monte Rosa with Walser timber villages and trails between lakes.",
  "h-it-altabadia": "A Ladin valley with villages below the Sella group and, above them, the wide Fanes-Sennes-Braies plateau with herders' huts.",
  "h-it-renon": "A plateau above Bolzano with the Earth Pyramids, views of the Dolomites and an old narrow-gauge tram.",
  "h-it-venosta": "A dry sunny valley with old Waalwege irrigation paths and the glacial Val Senales, where Ötzi was found.",
  "h-it-bormio": "The high Rhaetian Alps in Stelvio National Park, from the Cancano lakes to the Stelvio Pass.",
  "h-it-rhemes": "A quiet valley on the western edge of Gran Paradiso, with glaciers behind and herds of ibex.",
  "h-it-valgrande": "Italy's largest wilderness, roadless, with deep forested valleys and abandoned alpine villages.",
  "h-it-majella": "A high limestone massif in Abruzzo, with hermitages in the rock, canyons and wild valleys.",
  "h-it-sibillini": "A national park in the Apennines, with the barren Piano Grande plateau that blooms in every colour in June.",
  "h-it-apuane": "Marble mountains in Tuscany, sharp as the Dolomites, just above the sea, with iron ladders and old quarries.",
  "a07cfcee51366ca6c4afed4cfa202038894c14e2":
    "Pinzolo in Val Rendena, on the slopes of Doss del Sabion, with views of the Brenta Dolomites and the Adamello glacier. Linked by pistes with Madonna di Campiglio.",
  "h-it-arabba":
    "A village between the Sella massif and the Marmolada, on the Sellaronda. The ridges look onto the Marmolada glacier, and Col di Lana still bears traces of the First World War.",
  "h-it-canazei": "A Ladin valley between the Sella, Sassolungo and Catinaccio massifs, on the Sellaronda. The closest base for Passo Pordoi and Piz Boè.",
  "h-it-selva": "The highest village in Val Gardena, on the Sellaronda. The Sassolungo rises above it, with the Gardena and Sella passes close by.",
  "h-smokovec": "The best base for the Velická and Great Cold valleys below Gerlach. The Hrebienok funicular leads to huts, lakes and high passes.",
  "h-zdiar": "A highland village below the Belianske Tatras, the limestone and greenest part of the range. Quieter than the main resorts.",
  "h-podbanske": "A quiet gateway to the Kôprová and Tichá valleys and the southern Western Tatras. Long approaches and few people.",
  "h-ziarska": "A valley on the Liptov side of the Western Tatras with a hut halfway up. Starting point for Baranec and the Žiarske saddle."
};
