import { db } from "@workspace/db";
import { citiesTable, lignesTable, arretsTable, horairesTable, usersTable } from "@workspace/db";
import { hashPassword } from "./auth";
import { logger } from "./logger";

const DEFAULT_HORAIRES = [
  "05:00","06:00","07:00","08:00","09:00","10:00",
  "11:00","12:00","13:00","14:00","15:00","16:00",
  "17:00","18:00","19:00","20:00","21:00","22:00",
];

type Ligne = { numero: string; nom: string; variante: string | null; itineraire: string[] };

const DATA: Record<string, Ligne[]> = {
  "Ouagadougou": [
    { numero: "1", nom: "Karpala - Terminus Naba Koom", variante: null, itineraire: ["Station SOGEL B","Palais de justice","Lycée Thomas Sankara","Clinique KASSAM","Pharmacie magnificat","Station FAMA","SOGEL B ancien terminus","District sanitaire de Bogodogo","SIAO","Maison de la Femme","Hôpital pédiatrique","Av. Charles de Gaulle","SP/CNLS","OST","Av de l'indépendance","Trésor public","DG Police Nationale","SONAPOST siége","Maison du peuple","Terminus Naba Koom"] },
    { numero: "2", nom: "Yamtenga - Terminus Naba Koom", variante: null, itineraire: ["Yamtenga (lycée communal)","Katre Yare","Mairie de Bogodogo","Village artisanal de Ouagadougou","District sanitaire de Bogodogo","DR SONABEL","Ouaga inter","Rondpoint de la patte d'Oie","AV Basawarga","Château du Mogho Naba","Station OILYBIA","Grande mosquée de Ouaga","L'église Central des assemblés de DIEU","Terminus Naba Koom"] },
    { numero: "2B", nom: "Balkuy - Terminus Naba Koom", variante: null, itineraire: ["Balkuy","Trame d'accueil Ouaga 2000","Camp Baba SY","IAM Ouaga 2000","Echangeur du Sud","DR SONABEL","Plan Burkina","PETROFA ZAD","Gare Rahimo","Clinique Sandof","Saint Camille","Alimentation la surface","Marché de Zogona","Zone du Bois","CHU Yalagado","SP/CNLS","OST","Av. de l'indépendance","Trésor public","DG Police Nationale","SONAPOST siège","Maison du peuple","Terminus Naba Koom"] },
    { numero: "3", nom: "Bissighin - Terminus zone des écoles", variante: null, itineraire: ["DRB Bissighin","Carrefour Rimkieta","Kilwin","Echangeur du nord","Marché de baskuy","Kolog naba","Staf Larlé","Place de la nation","Maison du peuple","Rondpoint des Nations Unies","DG Police nationale","Terminus Zone des écoles"] },
    { numero: "4", nom: "Sandogo - Terminus zone des écoles", variante: null, itineraire: ["Sandogo","Alimentation bon Samaritin","Boulangerie wend konta","ONEA siège (pissy)","SONABHY","Echangeur de l'ouest","Station TOTAL Gounghin","Maison de retraite Antoine Nanga","DR LONAB","Ecole nationale de la Police","ESCO IGES","Service de passports","Place de la Nation","Maison du peuple","Rond-point des Nation Unies","DG police nationale","Terminus Zone des écoles"] },
    { numero: "4B", nom: "Zagtouli - Terminus zone des écoles", variante: null, itineraire: ["Maison des jeunes Zagtouli","Mairie de Boulmiougou","ONEA siège (Pissy)","SONABHY","Echangeur de l'Ouest","Marché de Gounghin","Eglise AD","Service des passports","Place de la Nation","Maison du peuple","Rond-point des Nations Unies","DG Police Nationale","Terminus Zone des écoles"] },
    { numero: "5", nom: "Sigui Yaar de Bargo (route de Fada) - Terminus Naba Koom", variante: null, itineraire: ["Sigui Yaar de Bargo","Station ORYX Signonghin","Carrefour Saaba","Marché de Bendogo","Echangeur de l'Est","Gare de l'Est","ENAREF","CHU Yalagado OUEDRAOGO","SP/CNLS","OST","Av. de l'indépendance","Trésor public","DG Police Nationale","SONAPOST siège","Maison du peuple","Terminus Naba Koom"] },
    { numero: "5B", nom: "Terminus One School (Saaba) - Terminus Naaba Koom", variante: null, itineraire: ["Terminus One school","Barrage de Kaongo","CSPS de Saaba","Marché de Saaba","Préfecture de Saaba","Lycée Privé Elisa","Station OTAM","RN4","Marché de Benogo","Echangeur de l'Est","Hôpital Yalgado","Naba Koom"] },
    { numero: "6", nom: "Koulweoguin - Terminus Naba Koom", variante: null, itineraire: ["Château d'eau de Koulwéoghin","Marché de Tanghin","Collège Protestant","Carrefour Sœur Josephine (Barrage N°2)","SONABEL","Paspanga","Avenue de la liberté (av. 56)","PPI","ONATEL","Av. de la Nation","Terminus Naba Koom"] },
    { numero: "6B", nom: "Voie de contournement (route de Kaya) - Terminus Naaba Koom", variante: null, itineraire: ["Voie de contournement","Station SODIGAZ","Ancien Péage","Nioko II","Marché de Nioko","Cité Universitaire Kossodo","Rond-point de Kossodo","Siège de la SOTRACO","Faso Parc","L'hotel Silmandé","CHU Yalgado OUEDRAOGO","SP/CNLS","OST","Av. de l'indépendance","Trésor public","DG Police nationale","SONAPOST siège","Maison du peuple","Terminus Naaba Koom"] },
    { numero: "9", nom: "Saaba - Terminus Naba koom (via Taabtenga et maison de la Femme)", variante: null, itineraire: ["Mairie de Saaba","Marché de Saaba","Marché de Taabtenga","Station OTAM","Musée National","Maison de la Femme","Jardin Simporé","Pharmacie Trinité","Boinsé Yaar","Archevéché","Clinique Philadelphie","Trésor public","Av. de l'indépendance","DG Police Nationale","SONAPOST siège","Maison du peuple","Terminus Naba Koom"] },
    { numero: "10", nom: "CHU de Tengandogo - Terminus zone des écoles", variante: null, itineraire: ["CHU de Tengandogo","Cimétière route de Saponé","Rond-point de la Patte-d'Oie","Station OTAM Paaglayiri","Mosquée Saha","Ecole des Télécommunications","Marché de Naab Raaga","Lycée Bambata","Lycée Marien N'Gouabi","Place de la Nation","Maison du peuple","Rond-point des Nations Unies","DG Police nationale","Terminus Zone des écoles"] },
    { numero: "11", nom: "Station SOPEDIS de Rimkiéta - Terminus Naaba Koom (via Sankaryaré)", variante: null, itineraire: ["Naaba Koom","Rondpoint Nations Unies","Sankaryaaré","Avenue 56","Marché de 10","Laafi yaar","Marché Rimkieta","Terminus Station SODEPIS de Rimkiéta"] },
    { numero: "12", nom: "Bonheur ville - Terminus zone des écoles", variante: null, itineraire: ["Rond-point de la Transition","75ème anniversaire","Savane FM","Station PETROFA Cissin","Lycée Mixte de Gounghin","Stade Réné MONORY","Terrain du Mogho Naba","Cathédrale","Hôtel de ville","SOBCA","Rond-point des Nations Unies","DG Police nationale","Terminus Zone des écoles"] },
    { numero: "13", nom: "Kamboinsin - Terminus zone des écoles (via échangeur du Nord)", variante: null, itineraire: ["Terminus PMK","Station ORYX","Marché de Kamboinsin","Séminaire de Kossoghin","Hopital Paul 6","Echangeur du Nord","Caisse populaire de Nonsin","Marché de 10 yaar","Marché de Larlé","Lycée Marien N'Gouabi","Place de la Nation","Maison du peuple","Rond-point des Nations Unies","DG Police nationale","Terminus zone des écoles"] },
    { numero: "15", nom: "Naaba Koom - Terminus Belle Ville (Watinoma)", variante: null, itineraire: ["NK","AV. Mgr Thevenoud","Stade municipal","Terrain Mogho Naaba","Naab Raaga","Mosquée Saha","CNSS","Rond point des Tensoba (Patte d'oie)","Feu tricolore Cité ASECNA","Cité ASECNA","Lycée Trikouni","Rondpoint Faso Kosam","Lycée Benaja","Château ONEA","SOMOUF Oil","Station Shell","CEB Ouaga 6","Terminus Belle ville (Watinoma)"] },
    { numero: "16", nom: "Bassinko - Terminus Naba Koom", variante: null, itineraire: ["Terminus central NK","Echangeur du Nord","Lycée Municipal de Ouagadougou","Cité AZIMMO","Lycée Avé Maria","Marché de bétail","RN2","Eau maman (Tronçon cités de Bassinko)"] },
    { numero: "17", nom: "Boassa - Terminus zone des écoles", variante: null, itineraire: ["Boassa","Sandogo","Alimentation bon Samaritin","Boulangerie wend konta","ONEA siège (pissy)","SONABHY","Echangeur de l'ouest","Station TOTAL Gounghin","Maison de retraite Antoine Nanga","DR LONAB","Ecole nationale de la Police","ESCO IGES","service de passports","Place de la Nation","Maison du peuple","rond-point des Nation Unies","DG police nationale","Terminus Zone des écoles"] },
    { numero: "Intercommunale", nom: "Ouagadougou - Koubri", variante: null, itineraire: ["Marché de Koubri","Mairie de Koubri","Collège Saint Antoine","Ecole de Kiendpalgo","Château d'eau de Balkuy (DRB Balkuy)","Village Nongtaaba","Total Trame d'accueil Ouaga 2000","Camp Baba SY","CCVA","Gare routière"] },
    { numero: "Intercommunale", nom: "Ouagadougou - Ziniaré", variante: null, itineraire: ["Terminus de Ziniaré (ex gare routière)","CHR de Ziniaré","Bangrin","Nongana","Commune de Loumbila","Cité Wendpanga","Nioko II","Rond point Kossodo","SOTRACO siège","Hôtel sopatel","CHU Yalgado OUEDRAOGO","SP/CNLS","AV de l'indépendance","Trésor public","DG Police National","SONAPOST","Rond-point des Nations Unies","Maison du peuple","Terminus Naba Koom"] },
    { numero: "Intercommunale", nom: "Ouagadougou - Pabré", variante: null, itineraire: ["Mémorial Thomas SANKARA (MTS)","Carfo Paspanga","RTB","Rond point des Nations unies","Maison du Peuple","Place de la Nation","Lycée Marien N'Gouabi","Lycée kolog Naba","CMA Paul VI","Séminaire de Kossoghin","Lycée de l'Alliance Chrétienne (LAC)","PMK","Mosquée de vendredi de Pabré"] },
    { numero: "Spéciale UO1", nom: "De la cité universitaire de KOSSODO au SIAO via UO1", variante: null, itineraire: ["Cour de la cité","Mosquée de vendredi de KOSSODO","Tan Aliz","Boulangerie Somgandé","Echangeur de l'Est","LTO","UO1","ISIG siège","Pharmacie Nemadis","SIAO"] },
    { numero: "Spéciale UO1", nom: "De la cité universitaire de la patte d'oie à UO1 via SIAO", variante: null, itineraire: ["Cité universitaire de la patte d'oie","Échangeur Ouaga 2000 (route de Pô)","CMA du 30","SIAO","Pédiatrie Charles DE GAULE","TSR","UO1"] },
    { numero: "Spéciale UO1", nom: "De la cité Larlée à UO1", variante: null, itineraire: ["Larlé","STAF (cité Brigitte PROS)","Marien N'gouabi","SOBCA","UO1"] },
    { numero: "Spéciale UTS", nom: "Axe 1", variante: null, itineraire: ["UO1","CHU Charles DE GAULLE","Echangeur de l'Est","Carrefour de Saaba","Bargo","Péage","Université Thomas SANKARA"] },
    { numero: "Spéciale UTS", nom: "Axe 2", variante: null, itineraire: ["SIAO","CHU Charles DE GAULLE","Echangeur de l'Est","Carrefour de Saaba","Bargo","Péage","Université Thomas SANKARA"] },
    { numero: "Spéciale UTS", nom: "Axe 3", variante: null, itineraire: ["CHU Yalgado OUEDRAOGO","ENAREF","Echangeur de l'Est","Carrefour de Saaba","Bargo","Péage","Université Thomas SANKARA"] },
  ],
  "Bobo Dioulasso": [
    { numero: "1", nom: "Terminus Cité universitaire de Belleville (CROUB) - Place Tiéfo Amoro", variante: null, itineraire: ["Terminus Cité universitaire de Belleville (CROUB)","Lycée national","Conseil régional des haut bassins","Av. André Kambou","Av. Djibril Viinama","Acart ville sud","Caisse populaire colsama","Marché de fruits","Commissariat de l'arrondissement 6","Av Pepin Malbherb","BCEAO","CHU Sourou SANOU","Av de la nation"] },
    { numero: "1B", nom: "Terminus Cité verte de Belleville - Place Tiéfo Amoro", variante: null, itineraire: ["Terminus Cité verte de Belleville","INSSA","Lycée Cheik Anta DIOP III","Complexe scolaire Carmel","Pharmacie Aayat","Stade Lamizana","SNC","Agence SOTRACO","Pont Accart-ville","Shell Diaradougou","Place du Paysan","Rondpoint de la CAF"] },
    { numero: "2", nom: "Terminus station oryx route de Ouaga - place Tiéfo Amoro", variante: null, itineraire: ["Terminus station oryx route de Ouaga","Avenue de l'union Européenne","Place de la femme","Boulevard de l'indépendance","Place du paysan","Monument de la CAF"] },
    { numero: "2B", nom: "Marché de Yegueresso route de Ouaga - Place Tiéfo Amoro", variante: null, itineraire: ["Marché de Yegueresso route de Ouaga","Avenue de l'union Européenne","Place de la femme","Boulevard de l'indépendance","Place du paysan","Monument de la CAF"] },
    { numero: "3", nom: "Terminus Station Petro Sar (Route de Bama) - Place Tiéfo Amoro", variante: null, itineraire: ["Terminus Station Petro Sar (Route de Bama)","Cité Bobo 2010","Avenue du cinquantenaire","Boulevard de l'Indépendance","Poste Hamdalaye","Avenue de l'Unité"] },
    { numero: "4", nom: "Terminus station oryx route de Ouagadougou - Place Tiéfo Amoro", variante: null, itineraire: ["Terminus station oryx route de Ouagadougou","Avenue de l'union européenne","Place de la femme","Rue Vicens","Hôtel de ville","Stade Wobi","Place du paysan","Monument de la CAF"] },
    { numero: "5", nom: "Terminus Dépôt pharmaceutique de Farako Ba - Place Tiéfo Amoro", variante: null, itineraire: ["Terminus Dépôt pharmaceutique de Farako Ba","Centre Agricole Polyvalent de Matourkou","Avenue Sangoulé LAMIZANA","Avenue de l'Indépendance","Rondpoint de la Nation","Avenue de la Nation (LONAB)","DR SONABEL"] },
    { numero: "6", nom: "Terminus logement sociaux de Ouezzinville - Place Tiéfo Amoro", variante: null, itineraire: ["Terminus logement sociaux de Ouezzin-Ville","Hôtel la consolatrice","Rue Sib Sie","Station shell de Bindougousso","Boulevard de l'indépendance","Place du paysan","Monument de la CAF"] },
    { numero: "7", nom: "Terminus CSPS de Santidougou - Place Tiéfo Amoro", variante: null, itineraire: ["Terminus CSPS de Santidougou","Rue Nazi Boni","Boulevard de l'indépendance","Rondpoint du paysan"] },
    { numero: "8", nom: "Terminus djoulankolo-logo - Place Tiéfo Amoro", variante: null, itineraire: ["Terminus djoulankolo-logo","Hôtel la consolatrice","Avenue Nelson Mandela","Place de la femme","ENEP","Maison de la culture","Place du cinquantenaire","Camp Kuinima","UCAO","Place de la Nation","Avenue de la Nation"] },
    { numero: "9", nom: "Terminus marché du 22 - Zone des écoles", variante: null, itineraire: ["Terminus marché du 22","Amphi du 22","SNC","Boulevard de l'indépendance","CMA de DO","Aprosar","Plateau de yeguere","Station SKI","Club SONABEL Accart ville sud","Mosquée d'hamdalaye","Tiéfo Amoro","Av de la nation","Place de la nation","Av. Charles DE GAULLES","Restaurant Orphée","LOC","Terminus Dafra auto-école (zone des écoles)"] },
    { numero: "10", nom: "Terminus Tiéfo Amoro - IRA", variante: null, itineraire: ["Terminus Tiéfo Amoro","Commissariat de l'arrondissement 6","Rue bakoli barro","Marché de fruits","Ex-restaurant le trigone","Avenue de l'intégration","Station total route de Orodara","Select hôtel de lafiabougou","Lycée maxwell","Résidence du président du faso","Village de SAMAGAN","Huilerie de SAMAGAN"] },
    { numero: "13", nom: "Terminus UCAO - Terminal INSSA", variante: null, itineraire: ["Terminus UCAO","Rondpoint du cinquantenaire","Av.Leauveau","Sapeur pompier","Rondpoint place de la Nation","Av.de la Nation","LONAB","Place Tiefo Amoro","AV.de l'Unité","BCEAO","AV.de l'Independance","BRAKINA","Rondpoint Blaise Khadafi","Rue 20.07","Trigone","Station Total Colsama","Pharmacie Mah TA","Terminal INSSA"] },
    { numero: "Intercommunale", nom: "Terminus Tiéfo Amoro - Mairie de BAMA", variante: null, itineraire: ["Terminus Tiéfo Amoro","POSTE de Hamdalaye","Station Shell Diaradougou","Gare de Dandé","Société TIMINI","ANATRANS","Bandara","Village de Banakélédaga"] },
    { numero: "Spéciale", nom: "Station total route Ouaga - Université Nazi BONI de Nasso", variante: null, itineraire: ["Station total route de Ouaga","Place de la femme","Shell Bindougousso","Anphi du 22","Pharmacie HAYAT","Cité universitaire Nazi BONI"] },
    { numero: "Spéciale", nom: "Terminus Medersa Salam - Université Nazi BONI de Nasso", variante: null, itineraire: ["Terminus Medersa Salam de Bindougousso","Avenue Nelson MANDELA","Rond-point de la femme","Boulevard de l'indépendance","AMPHI du 22","Pharmacie HAYAT","Cité universitaire (CROUB)","Université Nazi BONI de Nasso"] },
    { numero: "Spéciale", nom: "Station Shell Place de la femme (Sarfalao) - Université Nazi Boni", variante: null, itineraire: ["Station Shell Place de la femme (Sarfalao)","ENEP","Maison de la culture","Place du cinquantenaire","Place de la Nation","Tiéfo Amoro","BCEAO","Ex Restaurant le trigone","Pharmacie HAYAT","Cité Universitaire de Belle ville","Université Nazi Boni"] },
  ],
  "Koudougou": [
    { numero: "1", nom: "Terminus Cité des forces vives - Université Norbert ZONGO", variante: null, itineraire: ["Terminus Cité des forces vives","Gouvernorat","Place de la Nation","Hôtel BenebSouka","SONAPOST","Mairie","Pharmacie Kuilgnooré","Hôtel administratif","Terminus central","Université Norbert ZONGO"] },
    { numero: "1 bis", nom: "Terminus Cité des forces vives - Terminus central", variante: null, itineraire: ["Terminus Cité des forces vives","Gouvernorat","Place de la Nation","Avenue Dreux","UBA","Police Nationale","Mairie","Pharmacie Kuilgnooré","Hôtel administratif","Terminus central"] },
    { numero: "3", nom: "Terminus Goundi (route de Dédougou) - Terminus Gare routière", variante: null, itineraire: ["Terminus Goundi (route de Dédougou)","Cité BAZIE","Université de Koudougou","Terminus central","Hôtel administratif","Pharmacie Kuilgnooré","SONABEL","Hôtel de ville","ENSP","SONAPOST","Palais Maurice YAMEOGO","BICIA B","Hôtel BenebSouka","Banque BDU Koudougou","Terminus Gare routière"] },
    { numero: "5", nom: "Terminus RTB (route de Réo) - Terminus site de concassage de granite", variante: null, itineraire: ["Terminus RTB (route de Réo)","Lycée professionnel Maurice YAMEOGO","Rondpoint marché quartier Bourkina","Hôtel Ramongwendé","Terminus central","Hôtel administratif","Pharmacie Kuilgnooré","SONABEL","Mairie","ENSP","SONAPOST","UBA","Police nationale","Station ELIKAN","Écoles primaires publiques bloc Sud","OilLybia","Collège St Joseph MOUKASSA","CCVA","Terminus site de concassage de granite"] },
    { numero: "6", nom: "Terminus Lycée WendSongda (route de Yako) - Terminus central", variante: null, itineraire: ["Terminus Lycée WendSongda (route de Yako)","Hôpital de l'Amitié","Cathédrale de Koudougou","SONAPOST","Mairie","SONABEL","Pharmacie Kuilgnooré","Marché du Bourkina","Hôtel Ramongwendé","Terminus central"] },
    { numero: "7", nom: "Terminus site de concassage de granite - Terminus central", variante: null, itineraire: ["Terminus site de concassage de granite","Collège Moukassa","Palais royal","Petit séminaire","Association Village Laafi","Terminus central"] },
    { numero: "Intercommunale", nom: "Koudougou - Réo", variante: null, itineraire: ["Terminus marché de Réo","Relais RTB Koudougou","Lycée professionnel Maurice YAMEOGO","Rondpoint marché quartier Bourkina","Hôtel Ramongwendé","Terminus central","Hôtel administratif","Pharmacie Kuilgnooré","SONABEL","Mairie","Palais Maurice YAMEOGO","Hôtel BenebSouka","Terminus Place de la Nation"] },
    { numero: "Intercommunale", nom: "Koudougou - POA", variante: null, itineraire: ["Terminus marché de POA","Mairie de POA","Collège RE Ralo","Tiguindela","Eglise catholique de Ramongo","Mairie de Ramongo","Pharmacie kuilgnooré","Société Eau YAM","Lycée départemental de ramongo","Péage","Cité des forces vives","Lycée privée kiswendsida","Marché de KASSOUM","ABPAM","Ancien péage","Gouvernorat","Splendide hôtel","Alimentation Sougri Nooma","Place de la nation","Hôtel benb souka","La poste","Mairie de Koudougou","Pharmacie kuilgnoore","Hôtel administratif","Terminus central","Université Norbert Zongo"] },
    { numero: "Intercommunale", nom: "Koudougou - Sabou", variante: null, itineraire: ["Place de la Nation","Moukassa","Site de concassage de granite","Village de Koundé","Village de Sourgou","Terminus Carrefour SABOU sur RN1"] },
    { numero: "Intercommunale", nom: "Koudougou - Ténado", variante: null, itineraire: ["Terminus marché de Ténado","Salle des fêtes de la Mairie de Ténado","Restaurant 444 manguiers","Marché de Koulkoudi","Terminus Goundi","Ligne 3"] },
  ],
  "Ouahigouya": [
    { numero: "LO1", nom: "Terminus Wend Pouiré - Collège privé Vénégré", variante: null, itineraire: ["Terminus Wend Pouiré","Lycée Yadéga","Le grand marché","La place de la nation","Le collège sainte marie","La chambre de commerce","Le CHU de Ouahigouya"] },
    { numero: "LSE1", nom: "Terminus université de Ouahigouya - Place de la nation", variante: null, itineraire: ["Terminus université de Ouahigouya","Station April oil","La gare routière","La cathédrale","Coris Bank","L'agence Moov Africa"] },
    { numero: "LSE2", nom: "Terminus ENEP - Place de la nation", variante: null, itineraire: ["Terminus ENEP","Lycée professionnel de ouahigouya","Le lycée Yamwaya","La SONAGESS","Le gouvernorat"] },
    { numero: "Spéciale Etudiant", nom: "LSE n°2", variante: null, itineraire: ["Terminus ENEP","Lycée municipal via la RN10","La salle polyvalente","La cathédrale","Le rond point Nazi BONI","La Poste Burkina","Ecole du camp de la deuxième region militaire","Banque atlantique","Rond point de la Femme","Lycée CSPE"] },
    { numero: "Spéciale Etudiant", nom: "LSE n°1", variante: null, itineraire: ["Terminus Université de Dédougou","Village de souri au rond point Nazi Boni","L'agence ONEA de Dédougou","Le gouvernorat","La Direction Régionale de l'Habitat et de l'Urbanisme"] },
  ],
  "Dédougou": [],
};

export async function seedDatabase(): Promise<void> {
  const existing = await db.select().from(citiesTable).limit(1);
  if (existing.length > 0) {
    logger.info("Database already seeded, skipping");
    return;
  }

  logger.info("Seeding database with SOTRACO data...");

  for (const [cityName, lignes] of Object.entries(DATA)) {
    const [city] = await db.insert(citiesTable).values({ name: cityName }).returning();

    for (const ligne of lignes) {
      const [insertedLigne] = await db.insert(lignesTable).values({
        numero: ligne.numero,
        nom: ligne.nom,
        variante: ligne.variante,
        cityId: city.id,
      }).returning();

      for (let i = 0; i < ligne.itineraire.length; i++) {
        await db.insert(arretsTable).values({
          ligneId: insertedLigne.id,
          nom: ligne.itineraire[i],
          ordre: i + 1,
        });
      }

      for (let i = 0; i < DEFAULT_HORAIRES.length; i++) {
        await db.insert(horairesTable).values({
          ligneId: insertedLigne.id,
          heure: DEFAULT_HORAIRES[i],
          ordre: i + 1,
        });
      }
    }
  }

  await db.insert(usersTable).values({
    email: "admin@moovy.bf",
    name: "Admin MOOVY",
    passwordHash: hashPassword("Admin@2026!"),
    role: "admin",
  });

  logger.info("Database seeded successfully");
}
