import type { TopicContent } from "../../shared/types.ts";

export const C1_PART2_TOPICS: TopicContent[] = [
  {
    id: "c1-05",
    level: "C1",
    order: 5,
    titleDe: "Globale Nachhaltigkeit & Stadtplanung",
    titleEn: "Global Sustainability & Urban Design",
    description: "Circular economy, heat-resilient cities, and climate litigation.",
    goetheFocus: "Conditional & consecutive syntax without 'wenn' (V1 conditionals)",
    vocab: [
      {
        id: "c1-05-v1",
        article: "die",
        word: "Kommune",
        plural: "die Kommunen",
        partOfSpeech: "Nomen",
        english: "municipality, local authority",
        exampleDe:
          "Ohne ausreichende Fördermittel des Bundes kann kaum eine Kommune ihre Wärmeversorgung zügig umbauen.",
        exampleEn:
          "Without sufficient federal funding, hardly any municipality can rapidly convert its heating supply.",
        clozeDe:
          "Bei der Entsiegelung dicht bebauter Innenstädte trägt jede ___ die operative Verantwortung vor Ort.",
        clozeAnswer: "Kommune",
      },
      {
        id: "c1-05-v2",
        article: "die",
        word: "Klage",
        plural: "die Klagen",
        partOfSpeech: "Nomen",
        english: "lawsuit, legal claim",
        exampleDe:
          "Nach mehreren erfolgreichen Umweltverfahren wächst die Zahl internationaler Klagen gegen Großemittenten.",
        exampleEn:
          "Following several successful environmental cases, the number of international lawsuits against major emitters is growing.",
        clozeDe:
          "Das Oberlandesgericht wies die ___ des Umweltverbandes mangels unmittelbarer Betroffenheit zunächst ab.",
        clozeAnswer: "Klage",
      },
      {
        id: "c1-05-v3",
        article: "die",
        word: "Ressource",
        plural: "die Ressourcen",
        partOfSpeech: "Nomen",
        english: "resource",
        exampleDe:
          "Eine konsequente Kreislaufwirtschaft schont primäre Ressourcen und reduziert industrielle Abfallströme.",
        exampleEn:
          "A consistent circular economy conserves primary resources and reduces industrial waste streams.",
        clozeDe:
          "Wasser entwickelt sich in trockenen Sommermonaten selbst in Mitteleuropa zu einer knappen ___.",
        clozeAnswer: "Ressource",
      },
      {
        id: "c1-05-v4",
        article: "das",
        word: "Ökosystem",
        plural: "die Ökosysteme",
        partOfSpeech: "Nomen",
        english: "ecosystem",
        exampleDe:
          "Renaturierte Flussauen stabilisieren lokale Ökosysteme und bieten zugleich wirksamen Hochwasserschutz.",
        exampleEn:
          "Renatured river floodplains stabilize local ecosystems and simultaneously provide effective flood protection.",
        clozeDe:
          "Sobald Feuchtgebiete trockengelegt werden, verliert das gesamte regionale ___ seine Speicherfähigkeit.",
        clozeAnswer: "Ökosystem",
      },
      {
        id: "c1-05-v5",
        article: "",
        word: "versiegeln",
        plural: "",
        partOfSpeech: "Verb",
        english: "to seal (soil with asphalt or concrete)",
        exampleDe:
          "Flächen mit Asphalt zu versiegeln verschärft sowohl sommerliche Hitzeinseln als auch Starkregenrisiken.",
        exampleEn:
          "Sealing land with asphalt exacerbates both summer heat islands and heavy-rain risks.",
        clozeDe:
          "Statt weitere Grünflächen am Stadtrand zu ___, sollten Kommunen vorrangig Brachen nachverdichten.",
        clozeAnswer: "versiegeln",
      },
      {
        id: "c1-05-v6",
        article: "",
        word: "verpflichten",
        plural: "",
        partOfSpeech: "Verb",
        english: "to legally obligate, bind",
        exampleDe:
          "Verfassungsgerichte können Gesetzgeber darauf verpflichten, verbindliche Reduktionspfade für Treibhausgase vorzulegen.",
        exampleEn:
          "Constitutional courts can obligate legislatures to submit binding reduction pathways for greenhouse gases.",
        clozeDe:
          "Neue Bauordnungen sollten Investoren gesetzlich ___, mindestens dreißig Prozent Recyclingbaustoffe einzusetzen.",
        clozeAnswer: "verpflichten",
      },
      {
        id: "c1-05-v7",
        article: "",
        word: "resilient",
        plural: "",
        partOfSpeech: "Adjektiv",
        english: "resilient",
        exampleDe:
          "Nur eine sozial durchmischte und begrünte Nachbarschaft erweist sich gegenüber Extremwetter als resilient.",
        exampleEn:
          "Only a socially mixed and green neighborhood proves resilient to extreme weather.",
        clozeDe:
          "Durch unterirdische Zisternen und schattige Alleen wird das Quartier gegenüber Hitzewellen deutlich ___.",
        clozeAnswer: "resilient",
      },
      {
        id: "c1-05-v8",
        article: "",
        word: "in Kraft treten",
        plural: "",
        partOfSpeech: "Ausdruck",
        english: "to enter into force, take legal effect",
        exampleDe:
          "Strengere Vorgaben für die Rückbaubarkeit öffentlicher Gebäude sollen bereits im kommenden Jahr in Kraft treten.",
        exampleEn:
          "Stricter requirements for the deconstructability of public buildings are set to take effect as early as next year.",
        clozeDe:
          "Die kommunale Satzung zur Dachbegrünung wird nach der Sommerpause verbindlich ___.",
        clozeAnswer: "in Kraft treten",
      },
    ],
    translations: [
      {
        id: "c1-05-tr-e1",
        tier: "easy",
        english:
          "If a city unseals asphalt surfaces, rainwater can seep away directly into the ground.",
        acceptedAnswers: [
          "Entsiegelt eine Stadt Asphaltflächen, kann Regenwasser direkt im Boden versickern.",
          "Entsiegelt eine Kommune Asphaltflächen, kann das Regenwasser unmittelbar im Boden versickern.",
        ],
        grammarHint:
          "Omit 'wenn' and begin the conditional clause directly with the finite verb 'Entsiegelt'.",
        keyGrammarPoint: "V1 conditional without 'wenn' (Indicative)",
      },
      {
        id: "c1-05-tr-e2",
        tier: "easy",
        english:
          "Urban heat islands are expanding so strongly that night temperatures scarcely cool down anymore.",
        acceptedAnswers: [
          "Städtische Hitzeinseln dehnen sich derart stark aus, dass die Nachttemperaturen kaum noch abkühlen.",
          "Städtische Hitzeinseln breiten sich so stark aus, dass die Temperaturen nachts kaum noch sinken.",
        ],
        grammarHint:
          "Express a consecutive result using 'derart stark ..., dass' or 'so stark ..., dass'.",
        keyGrammarPoint: "Consecutive clause ('derart ... dass')",
      },
      {
        id: "c1-05-tr-e3",
        tier: "easy",
        english:
          "Should the new building regulation take effect, developers must document all materials.",
        acceptedAnswers: [
          "Tritt die neue Bauverordnung in Kraft, müssen Bauherren sämtliche Materialien dokumentieren.",
          "Sollte die neue Bauverordnung in Kraft treten, müssen Bauträger alle Materialien dokumentieren.",
        ],
        grammarHint:
          "Use V1 'Tritt ... in Kraft' or 'Sollte ... in Kraft treten' without 'wenn'.",
        keyGrammarPoint: "V1 conditional with 'sollte' / indicative",
      },
      {
        id: "c1-05-tr-i1",
        tier: "intermediate",
        english:
          "Were municipalities to receive reliable funding, heat-resilient neighborhood parks could be built far faster.",
        acceptedAnswers: [
          "Erhielten Kommunen verlässliche Fördermittel, ließen sich hitzeresiliente Quartiersparks deutlich schneller anlegen.",
          "Würden Kommunen verlässliche Fördermittel erhalten, könnten hitzeresiliente Stadtteilparks weit schneller gebaut werden.",
        ],
        grammarHint:
          "Combine a Konjunktiv II V1 conditional ('Erhielten ...' / 'Würden ... erhalten') with 'ließen sich' or 'könnten'.",
        keyGrammarPoint: "V1 Konjunktiv II conditional",
      },
      {
        id: "c1-05-tr-i2",
        tier: "intermediate",
        english:
          "Raw-material prices are rising steadily; consequently, circular construction is becoming economically attractive.",
        acceptedAnswers: [
          "Die Rohstoffpreise steigen stetig; infolgedessen wird zirkuläres Bauen wirtschaftlich attraktiv.",
          "Die Rohstoffpreise klettern kontinuierlich, sodass zirkuläres Bauen wirtschaftlich attraktiv wird.",
        ],
        grammarHint:
          "Connect cause and result using the consecutive adverb 'infolgedessen' or the conjunction 'sodass'.",
        keyGrammarPoint: "Consecutive linkage ('infolgedessen' / 'sodass')",
      },
      {
        id: "c1-05-tr-i3",
        tier: "intermediate",
        english:
          "Unless industrial emissions fall noticeably, further climate lawsuits are virtually unavoidable.",
        acceptedAnswers: [
          "Sinken die industriellen Emissionen nicht spürbar, sind weitere Klimaklagen kaum vermeidbar.",
          "Es sei denn, die industriellen Emissionen sinken spürbar, lassen sich weitere Klimaklagen kaum vermeiden.",
        ],
        grammarHint:
          "Express a negative condition with V1 ('Sinken ... nicht ...') or 'es sei denn'.",
        keyGrammarPoint: "Negative V1 conditional / 'es sei denn'",
      },
      {
        id: "c1-05-tr-h1",
        tier: "hard",
        english:
          "Had urban planners preserved fresh-air corridors earlier, extreme summer heatwaves would have burdened inner cities far less.",
        acceptedAnswers: [
          "Hätten Stadtplaner Frischluftschneisen früher geschützt, hätten extreme Sommerhitzewellen die Innenstädte deutlich weniger belastet.",
          "Hätten Stadtplaner Frischluftkorridore eher erhalten, wären die Innenstädte durch extreme Hitzewellen weit geringer belastet worden.",
        ],
        grammarHint:
          "Form a V1 counterfactual past conditional using 'Hätten ... geschützt, hätten/wären ...'.",
        keyGrammarPoint: "V1 counterfactual past conditional",
      },
      {
        id: "c1-05-tr-h2",
        tier: "hard",
        english:
          "Assuming that material passports become mandatory throughout Europe, building demolition will lose its wasteful character.",
        acceptedAnswers: [
          "Gesetzt den Fall, dass Gebäuderessourcenpässe europaweit verpflichtend werden, verliert der Gebäudeabriss seinen verschwenderischen Charakter.",
          "Vorausgesetzt, dass Materialpässe europaweit verbindlich werden, büßt der Gebäuderückbau seinen verschwenderischen Charakter ein.",
        ],
        grammarHint:
          "Introduce the formal hypothetical premise with 'Gesetzt den Fall, dass' or 'Vorausgesetzt, dass'.",
        keyGrammarPoint: "High-register conditional ('gesetzt den Fall, dass')",
      },
      {
        id: "c1-05-tr-h3",
        tier: "hard",
        english:
          "The soil was sealed to such an extent that heavy rainfall immediately overwhelmed the sewer system, causing basement flooding.",
        acceptedAnswers: [
          "Der Boden war derart stark versiegelt, dass Starkregen die Kanalisation sofort überforderte und infolgedessen Keller überflutete.",
          "Die Flächen waren in einem solchen Ausmaß versiegelt, dass heftige Regenfälle das Kanalnetz umgehend überlasteten, wodurch Keller überflutet wurden.",
        ],
        grammarHint:
          "Combine consecutive 'derart ... dass' (or 'in einem solchen Ausmaß ..., dass') with a consequential clause.",
        keyGrammarPoint: "Nested consecutive syntax without 'wenn'",
      },
    ],
    reading: {
      easy: {
        tier: "easy",
        formatLabel: "Goethe C1 Lesen · Stadtplanungsbericht",
        title: "Schwammstadt statt Betonwüste: Wie Metropolen auf Extremhitze reagieren",
        passage:
          "Dicht bebaute Innenstädte heizen sich während sommerlicher Dürreperioden oft um mehrere Grad stärker auf als das umliegende Land. Dunkle Asphaltflächen und versiegelte Plätze speichern Sonnenwärme bis tief in die Nacht und lassen bei Starkregen kaum Wasser versickern. Um diesem doppelten Extrem zu begegnen, setzen moderne Planungsämter zunehmend auf das Konzept der Schwammstadt. Dabei werden versickerungsfähige Beläge verlegt, begrünte Retentionsmulden angelegt und Hausdächer mit hitzetoleranten Pflanzen versehen. Verdunstet gespeichertes Regenwasser an heißen Tagen über die Vegetation, sinkt die gefühlte Umgebungstemperatur im Straßenraum spürbar ab. Allerdings scheitert die rasche Umsetzung vielerorts noch an konkurrierenden Flächenansprüchen: Wo oberirdische Parkplätze, breite Fahrspuren oder unterirdische Leitungen Vorrang genießen, fehlt schlicht der Wurzelraum für widerstandsfähige Stadtbäume. Dennoch zeigen Pilotquartiere in Wien, Zürich und Hamburg, dass vorausschauende Stadtplanung sowohl Lebensqualität als auch Hochwasserschutz kostengünstiger sichert als spätere Katastrophenreparaturen.",
        questions: [
          {
            id: "c1-05-rd-e1",
            prompt: "What dual problem do dark asphalt and sealed urban squares create?",
            options: [
              "They store heat overnight and prevent rainwater infiltration during cloudbursts.",
              "They reflect too much sunlight and freeze sewer pipes in summer.",
              "They reduce property values while increasing tree growth.",
              "They require constant repainting after light rain.",
            ],
            correctIndex: 0,
            evidenceQuote:
              "Dunkle Asphaltflächen und versiegelte Plätze speichern Sonnenwärme bis tief in die Nacht und lassen bei Starkregen kaum Wasser versickern.",
            explanation:
              "Sealed dark surfaces worsen both nocturnal heat retention and surface runoff.",
          },
          {
            id: "c1-05-rd-e2",
            prompt: "How does the 'sponge city' cool streets during hot weather?",
            options: [
              "By installing outdoor air-conditioning vents along highways",
              "Through evaporation of stored rainwater via vegetation on roofs and retention basins",
              "By banning residential construction in city centers",
              "Through pumping cold river water over asphalt lanes",
            ],
            correctIndex: 1,
            evidenceQuote:
              "Verdunstet gespeichertes Regenwasser an heißen Tagen über die Vegetation, sinkt die gefühlte Umgebungstemperatur im Straßenraum spürbar ab.",
            explanation:
              "Evapotranspiration from green roofs and swales lowers perceived street temperatures.",
          },
          {
            id: "c1-05-rd-e3",
            prompt: "What practical obstacle slows implementation in many cities?",
            options: [
              "Lack of rainfall anywhere in Central Europe",
              "Unwillingness of citizens to visit public parks",
              "Competing land demands from parking, wide lanes, and underground utilities leaving little root space",
              "Excessive legal protection for asphalt pavements",
            ],
            correctIndex: 2,
            evidenceQuote:
              "Wo oberirdische Parkplätze, breite Fahrspuren oder unterirdische Leitungen Vorrang genießen, fehlt schlicht der Wurzelraum für widerstandsfähige Stadtbäume.",
            explanation:
              "Car infrastructure and subsurface pipes crowd out tree root zones.",
          },
          {
            id: "c1-05-rd-e4",
            prompt: "What economic lesson do pilot districts in Vienna, Zurich, and Hamburg offer?",
            options: [
              "Sponge-city infrastructure costs more than post-disaster reconstruction.",
              "Only tiny suburban villages can afford permeable pavements.",
              "Flood defenses work only without vegetation.",
              "Preventive urban design ensures quality of life and flood protection more cheaply than post-disaster repairs.",
            ],
            correctIndex: 3,
            evidenceQuote:
              "dass vorausschauende Stadtplanung sowohl Lebensqualität als auch Hochwasserschutz kostengünstiger sichert als spätere Katastrophenreparaturen.",
            explanation:
              "Proactive climate adaptation proves cheaper than repairing flood and heat damage.",
          },
        ],
      },
      intermediate: {
        tier: "intermediate",
        formatLabel: "Goethe C1 Lesen · Nachhaltigkeitsanalyse",
        title: "Vom Recycling zur echten Kreislaufwirtschaft am Bau",
        passage:
          "Der Bausektor zählt weltweit zu den ressourcenintensivsten Wirtschaftszweigen, weil Beton- und Stahlproduktion gewaltige Mengen an grauer Energie verschlingen und Abbruchmaterialien bislang meist minderwertig als Straßenunterbau geschreddert werden. Eine echte Kreislaufwirtschaft verlangt weit mehr als nachträgliche Mülltrennung: Gebäude müssten bereits am Reißbrett als temporäre Rohstofflager konzipiert werden. Werden Tragelemente etwa verschraubt statt unlösbar verklebt und sämtliche verbauten Stoffe in einem digitalen Materialpass verzeichnet, lassen sich ganze Fassadenbauteile Jahrzehnte später sortenrein demontieren und gleichwertig wiederverwenden. Bislang bremsen jedoch Haftungsfragen und Normen diesen Wandel aus, da gebrauchte Stahlträger oder Ziegel oft aufwendig neu zertifiziert werden müssen, ehe Versicherer ihre Wiederverwendung billigen. Zudem bleiben Primärrohstoffe wie Kies und Sand vielfach so billig, dass sich der behutsame Rückbau rechnerisch kaum lohnt, solange ökologische Folgekosten nicht eingepreist sind. Erst wenn öffentliche Ausschreibungen zirkuläre Quoten verpflichtend vorschreiben, dürfte serielles Wiederverwenden vom Nischenprojekt zum wirtschaftlichen Standard avancieren.",
        questions: [
          {
            id: "c1-05-rd-i1",
            prompt: "Why does the author call current construction demolition practices insufficient?",
            options: [
              "Demolished materials are mostly downcycled as roadbed aggregate rather than reused at equal value.",
              "Concrete and steel cannot be separated under any circumstances.",
              "Recycling plants reject all brick waste.",
              "Buildings consume energy only after demolition.",
            ],
            correctIndex: 0,
            evidenceQuote:
              "und Abbruchmaterialien bislang meist minderwertig als Straßenunterbau geschreddert werden.",
            explanation:
              "Crushing materials for road fill represents low-value downcycling, not true circularity.",
          },
          {
            id: "c1-05-rd-i2",
            prompt: "What design practices enable buildings to serve as temporary material banks?",
            options: [
              "Using permanent adhesives instead of mechanical fasteners",
              "Bolting structural parts instead of gluing them and logging materials in a digital passport",
              "Eliminating steel components from commercial buildings",
              "Prohibiting facade renovations for fifty years",
            ],
            correctIndex: 1,
            evidenceQuote:
              "Werden Tragelemente etwa verschraubt statt unlösbar verklebt und sämtliche verbauten Stoffe in einem digitalen Materialpass verzeichnet, lassen sich ganze Fassadenbauteile Jahrzehnte später sortenrein demontieren und gleichwertig wiederverwenden.",
            explanation:
              "Reversible joints and digital material inventories allow high-grade reuse.",
          },
          {
            id: "c1-05-rd-i3",
            prompt: "Which two barriers currently impede circular reuse of building components?",
            options: [
              "Shortage of demolition cranes and worker resistance",
              "Lack of urban land and excess timber supply",
              "Costly recertification/liability hurdles plus cheap unpriced virgin sand and gravel",
              "Bans on digital passports by municipal offices",
            ],
            correctIndex: 2,
            evidenceQuote:
              "da gebrauchte Stahlträger oder Ziegel oft aufwendig neu zertifiziert werden müssen, ehe Versicherer ihre Wiederverwendung billigen. Zudem bleiben Primärrohstoffe wie Kies und Sand vielfach so billig",
            explanation:
              "Certification rules for reused parts and artificially cheap raw materials hinder uptake.",
          },
          {
            id: "c1-05-rd-i4",
            prompt: "What policy lever could make circular reuse the commercial norm?",
            options: [
              "Voluntary architecture awards every five years",
              "Lowering safety insurance standards for new bridges",
              "Banning public infrastructure tenders completely",
              "Mandatory circularity quotas in public procurement tenders",
            ],
            correctIndex: 3,
            evidenceQuote:
              "Erst wenn öffentliche Ausschreibungen zirkuläre Quoten verpflichtend vorschreiben, dürfte serielles Wiederverwenden vom Nischenprojekt zum wirtschaftlichen Standard avancieren.",
            explanation:
              "Public procurement quotas create reliable scale for circular construction.",
          },
        ],
      },
      hard: {
        tier: "hard",
        formatLabel: "Goethe C1 Lesen · Verfassungs- und Umweltrecht",
        title: "Klimaklagen vor Höchstgerichten: Korrektiv oder Übergriff in die Politik?",
        passage:
          "Seit Verfassungs- und Menschenrechtsgerichte in mehreren europäischen Staaten Regierungen dazu verpflichtet haben, unzureichende Emissionsziele nachzuschärfen, tobt eine Grundsatzdebatte über die Grenzen richterlicher Macht. Befürworter dieser sogenannten Klimaklagen betonen, dass Parlamenten durch kurzfristige Wahlzyklen häufig der Anreiz fehle, die Freiheitsrechte künftiger Generationen gegen heutige Mehrheitsinteressen abzusichern. Griffe die Justiz hier nicht als verfassungsrechtliches Korrektiv ein, würden ökologische Kipppunkte Tatsachen schaffen, die künftige demokratische Spielräume irreversibel einengten. Kritiker hingegen warnen vor einer schleichenden Entmachtung der Legislative: Gerichte verfügten weder über das Mandat noch über die wirtschaftspolitische Expertise, um detaillierte Sektorkürzungen gegen gesellschaftliche Verteilungskonflikte abzuwägen. Würden konkrete Verkehrs- oder Energiemaßnahmen im Gerichtssaal statt im Parlament entschieden, drohe zudem eine gefährliche Delegitimierung demokratischer Kompromissfindung. Genau betrachtet trennen besonnene Urteile jedoch klug zwischen Zweck und Mittel: Sie erzwingen verbindliche Schutzziele als Verfassungsgebot, überlassen die politische Ausgestaltung konkreter Instrumente aber ausdrücklich den gewählten Volksvertretungen.",
        questions: [
          {
            id: "c1-05-rd-h1",
            prompt: "Why do supporters view climate litigation as a necessary constitutional corrective?",
            options: [
              "Short electoral cycles weaken parliaments' incentive to protect future generations' freedoms.",
              "Parliaments lack constitutional authority to pass environmental taxes.",
              "Judges possess superior macroeconomic modeling software.",
              "Electoral turnout in environmental referenda is zero.",
            ],
            correctIndex: 0,
            evidenceQuote:
              "Befürworter dieser sogenannten Klimaklagen betonen, dass Parlamenten durch kurzfristige Wahlzyklen häufig der Anreiz fehle, die Freiheitsrechte künftiger Generationen gegen heutige Mehrheitsinteressen abzusichern.",
            explanation:
              "Short-term election incentives can lead legislatures to defer long-term ecological duties.",
          },
          {
            id: "c1-05-rd-h2",
            prompt: "What risk do critics warn against regarding judicial climate rulings?",
            options: [
              "Higher legal fees for energy corporations",
              "Erosion of legislative legitimacy if courts dictate detailed policy trade-offs without a democratic mandate",
              "Delayed implementation of municipal bike lanes",
              "Weakening of international criminal courts",
            ],
            correctIndex: 1,
            evidenceQuote:
              "Gerichte verfügten weder über das Mandat noch über die wirtschaftspolitische Expertise, um detaillierte Sektorkürzungen gegen gesellschaftliche Verteilungskonflikte abzuwägen. Würden konkrete Verkehrs- oder Energiemaßnahmen im Gerichtssaal statt im Parlament entschieden, drohe zudem eine gefährliche Delegitimierung demokratischer Kompromissfindung.",
            explanation:
              "Critics fear judicial overreach into distributive political choices properly settled by elected parliaments.",
          },
          {
            id: "c1-05-rd-h3",
            prompt: "How do prudent court rulings resolve the separation-of-powers tension according to the author?",
            options: [
              "By dismissing every climate petition automatically",
              "By drafting detailed national energy budgets inside the courtroom",
              "By mandating binding protection goals while leaving specific policy instruments to elected legislatures",
              "By transferring legislative seats to scientific advisory councils",
            ],
            correctIndex: 2,
            evidenceQuote:
              "Sie erzwingen verbindliche Schutzziele als Verfassungsgebot, überlassen die politische Ausgestaltung konkreter Instrumente aber ausdrücklich den gewählten Volksvertretungen.",
            explanation:
              "Courts uphold constitutional endpoints (ends) while preserving parliamentary discretion over policy tools (means).",
          },
          {
            id: "c1-05-rd-h4",
            prompt: "What irreversible threat would arise without judicial intervention, according to plaintiffs' supporters?",
            options: [
              "Complete abolition of parliamentary elections",
              "Collapse of municipal water pricing",
              "Loss of export tariffs in industrial sectors",
              "Ecological tipping points permanently narrowing future generations' democratic room for maneuver",
            ],
            correctIndex: 3,
            evidenceQuote:
              "Griffe die Justiz hier nicht als verfassungsrechtliches Korrektiv ein, würden ökologische Kipppunkte Tatsachen schaffen, die künftige demokratische Spielräume irreversibel einengten.",
            explanation:
              "Irreversible climate damage forecloses future citizens' practical choices and freedoms.",
          },
        ],
      },
    },
    listening: {
      easy: {
        tier: "easy",
        formatLabel: "Goethe C1 Hören · Stadtentwicklungsforum",
        title: "Umbau versiegelter Quartiere für extreme Sommer",
        contextEn:
          "Urban planner Martina Beck speaks with reporter David Braun during a walkthrough of a newly redesigned inner-city plaza.",
        maxReplays: 2,
        dialogue: [
          {
            speaker: "David Braun",
            gender: "male",
            lineDe:
              "Frau Beck, auf diesem Platz standen früher vierzig Pkw-Stellplätze auf dunklem Asphalt. Welche unmittelbare Wirkung beobachten Sie nach der Entsiegelung?",
            lineEn:
              "Ms. Beck, forty car parking spaces on dark asphalt used to occupy this square. What immediate effect do you observe after unsealing it?",
          },
          {
            speaker: "Martina Beck",
            gender: "female",
            lineDe:
              "Bereits im ersten Hitzesommer messen wir abends rund drei Grad kühlere Lufttemperaturen, weil die neuen Bäume und Beete gespeichertes Regenwasser verdunsten.",
            lineEn:
              "Already in the first hot summer, we measure air temperatures roughly three degrees cooler in the evening because the new trees and beds evaporate stored rainwater.",
          },
          {
            speaker: "David Braun",
            gender: "male",
            lineDe:
              "Gab es denn bei Anwohnern und Geschäften zunächst Widerstand gegen den Wegfall der Parkplätze?",
            lineEn:
              "Was there initially resistance among residents and shops against removing the parking spaces?",
          },
          {
            speaker: "Martina Beck",
            gender: "female",
            lineDe:
              "Durchaus, einige Einzelhändler fürchteten Umsatzeinbußen. Verweilt man jedoch heute unter schattigen Bäumen, steigen die Besucherzahlen in Cafés und Läden spürbar an.",
            lineEn:
              "Certainly, some retailers feared revenue losses. Yet today, as people linger under shady trees, visitor numbers in cafés and shops are rising noticeably.",
          },
          {
            speaker: "David Braun",
            gender: "male",
            lineDe:
              "Hätten die Kommunen solche Umbauten früher begonnen, ließen sich wohl auch teure Kanalschäden nach Starkregen eindämmen.",
            lineEn:
              "Had municipalities begun such conversions earlier, expensive sewer damage after heavy rain could probably also have been curbed.",
          },
        ],
        questions: [
          {
            id: "c1-05-ls-e1",
            prompt: "What measurable temperature change did Martina Beck report after unsealing the square?",
            options: [
              "Evening air temperatures dropped by roughly three degrees.",
              "Midday ground temperatures rose by three degrees.",
              "Winter temperatures became three degrees warmer.",
              "No cooling occurred until five years later.",
            ],
            correctIndex: 0,
            evidenceQuote:
              "Bereits im ersten Hitzesommer messen wir abends rund drei Grad kühlere Lufttemperaturen",
            explanation:
              "Evaporative cooling from trees and planted beds lowered evening temperatures by ~3°C.",
          },
          {
            id: "c1-05-ls-e2",
            prompt: "Why did local shopkeepers initially oppose the project?",
            options: [
              "They disliked planting shade trees.",
              "They feared losing revenue after the removal of parking spots.",
              "They were forced to pay the entire construction bill.",
              "They wanted wider delivery lanes for heavy trucks.",
            ],
            correctIndex: 1,
            evidenceQuote:
              "Durchaus, einige Einzelhändler fürchteten Umsatzeinbußen.",
            explanation:
              "Retailers worried that fewer car spaces would hurt customer turnout.",
          },
          {
            id: "c1-05-ls-e3",
            prompt: "How did foot traffic actually develop after the redesign?",
            options: [
              "Shops had to close during the summer months.",
              "Pedestrians avoided the square completely.",
              "Visitor numbers in cafés and stores increased noticeably thanks to shaded seating.",
              "Only commuters passed through without stopping.",
            ],
            correctIndex: 2,
            evidenceQuote:
              "Verweilt man jedoch heute unter schattigen Bäumen, steigen die Besucherzahlen in Cafés und Läden spürbar an.",
            explanation:
              "Pleasant shaded public space attracted more pedestrians and boosted local businesses.",
          },
          {
            id: "c1-05-ls-e4",
            prompt: "What additional benefit does David Braun highlight at the end?",
            options: [
              "Higher municipal parking fine revenues",
              "Faster inner-city car commutes",
              "Reduced property taxes for commercial landlords",
              "Curbing costly storm-sewer damage after heavy rainfall",
            ],
            correctIndex: 3,
            evidenceQuote:
              "ließen sich wohl auch teure Kanalschäden nach Starkregen eindämmen.",
            explanation:
              "Permeable squares absorb cloudbursts and relieve overwhelmed drainage systems.",
          },
        ],
      },
      intermediate: {
        tier: "intermediate",
        formatLabel: "Goethe C1 Hören · Fachgespräch Bauwirtschaft",
        title: "Graue Energie, Materialpässe und Rückbaupflicht",
        contextEn:
          "Moderator Martin Kurz speaks with architect Dr. Jan Peters and contractor Sandra Vogel about circular construction obligations.",
        maxReplays: 2,
        dialogue: [
          {
            speaker: "Martin Kurz",
            gender: "male",
            lineDe:
              "Herr Dr. Peters, weshalb fordern Architekten heute, bestehende Gebäude möglichst lange umzubauen, statt neu zu errichten?",
            lineEn:
              "Dr. Peters, why do architects today demand converting existing buildings for as long as possible rather than building anew?",
          },
          {
            speaker: "Dr. Jan Peters",
            gender: "male",
            lineDe:
              "Reißt man ein intaktes Bürohaus ab, vernichtet man all die graue Energie, die einst in Zement und Stahl steckte – und setzt beim Neubau sofort wieder gewaltige Emissionen frei.",
            lineEn:
              "If one demolishes an intact office building, one destroys all the embodied energy once invested in cement and steel—and immediately releases huge emissions again during new construction.",
          },
          {
            speaker: "Sandra Vogel",
            gender: "female",
            lineDe:
              "Dem stimme ich im Grundsatz zu, doch bei maroder Bausubstanz bleibt manchmal nur der Rückbau. Entscheidend ist, dass wir dabei Materialien sortenrein gewinnen.",
            lineEn:
              "I agree in principle, yet with dilapidated fabric sometimes only deconstruction remains. What matters is recovering materials cleanly sorted in the process.",
          },
          {
            speaker: "Martin Kurz",
            gender: "male",
            lineDe:
              "Frau Vogel, was verhindert in Ihrem Bauunternehmen bislang den routinemäßigen Einsatz gebrauchter Träger oder Fenster?",
            lineEn:
              "Ms. Vogel, what has so far prevented routine use of salvaged beams or windows in your construction firm?",
          },
          {
            speaker: "Sandra Vogel",
            gender: "female",
            lineDe:
              "Vor allem unklare Gewährleistungsregeln und hohe Lagerkosten. Solange frischer Baustoff billiger ist als geprüfte Gebrauchtware, rechnet sich die Kreislaufwirtschaft betriebswirtschaftlich kaum.",
            lineEn:
              "Above all, unclear warranty rules and high storage costs. As long as fresh building material is cheaper than inspected salvaged goods, the circular economy barely pays off financially.",
          },
          {
            speaker: "Dr. Jan Peters",
            gender: "male",
            lineDe:
              "Genau deshalb braucht die Branche einheitliche Materialpässe und eine echte CO2-Bepreisung von Primärbaustoffen – sonst verpuffen alle freiwilligen Appelle.",
            lineEn:
              "That is precisely why the sector needs uniform material passports and genuine carbon pricing on virgin materials—otherwise all voluntary appeals fizzle out.",
          },
        ],
        questions: [
          {
            id: "c1-05-ls-i1",
            prompt: "Why does Dr. Peters warn against demolishing intact buildings?",
            options: [
              "It destroys embodied energy in existing materials and causes massive new-build emissions.",
              "Demolition equipment violates urban noise laws.",
              "Architects lose historical design awards.",
              "Steel beams cannot be transported by truck.",
            ],
            correctIndex: 0,
            evidenceQuote:
              "Reißt man ein intaktes Bürohaus ab, vernichtet man all die graue Energie, die einst in Zement und Stahl steckte – und setzt beim Neubau sofort wieder gewaltige Emissionen frei.",
            explanation:
              "Demolition wastes embodied energy and doubles carbon emissions via replacement construction.",
          },
          {
            id: "c1-05-ls-i2",
            prompt: "What does Sandra Vogel emphasize when older structures cannot be saved?",
            options: [
              "Burning timber components for heating",
              "Recovering building materials cleanly sorted by type",
              "Burying crushed concrete in rural landfills",
              "Leaving structural shells abandoned",
            ],
            correctIndex: 1,
            evidenceQuote:
              "Entscheidend ist, dass wir dabei Materialien sortenrein gewinnen.",
            explanation:
              "Selective deconstruction preserves pure material streams for high-value reuse.",
          },
          {
            id: "c1-05-ls-i3",
            prompt: "What holds Sandra Vogel's firm back from routinely reusing salvaged elements?",
            options: [
              "Lack of qualified crane operators",
              "Consumer preference for plastic windows",
              "Unclear warranty liability, storage expenses, and cheaper virgin materials",
              "Complete prohibition on recycled steel",
            ],
            correctIndex: 2,
            evidenceQuote:
              "Vor allem unklare Gewährleistungsregeln und hohe Lagerkosten. Solange frischer Baustoff billiger ist als geprüfte Gebrauchtware, rechnet sich die Kreislaufwirtschaft betriebswirtschaftlich kaum.",
            explanation:
              "Warranty liability, logistics costs, and low virgin material prices make reuse uneconomical.",
          },
          {
            id: "c1-05-ls-i4",
            prompt: "What structural measures does Dr. Peters propose to overcome voluntary inertia?",
            options: [
              "Subsidizing primary cement factories",
              "Banning renovations of historic office buildings",
              "Exempting contractors from building safety norms",
              "Uniform material passports combined with carbon pricing for virgin materials",
            ],
            correctIndex: 3,
            evidenceQuote:
              "Genau deshalb braucht die Branche einheitliche Materialpässe und eine echte CO2-Bepreisung von Primärbaustoffen",
            explanation:
              "Digital tracking and internalizing carbon costs shift incentives toward circular reuse.",
          },
        ],
      },
      hard: {
        tier: "hard",
        formatLabel: "Goethe C1 Hören · Juristisches Streitgespräch",
        title: "Klimaklagen: Verfassungsauftrag oder Verschiebung der Gewaltenteilung?",
        contextEn:
          "Environmental law scholar Prof. Dr. Beate Krug debates constitutional lawyer Dr. Thomas Weiß on court-mandated climate action.",
        maxReplays: 2,
        dialogue: [
          {
            speaker: "Dr. Thomas Weiß",
            gender: "male",
            lineDe:
              "Frau Kollegin Krug, wenn Gerichte detaillierte Treibhausgasbudgets anmahnen, greifen sie in politische Prioritäten ein, die eigentlich vom gewählten Parlament verantwortet werden müssen.",
            lineEn:
              "Colleague Krug, when courts demand detailed greenhouse-gas budgets, they intervene in political priorities that actually must be answered for by the elected parliament.",
          },
          {
            speaker: "Prof. Dr. Beate Krug",
            gender: "female",
            lineDe:
              "Verstieße ein Gesetz nicht gegen grundrechtliche Schutzpflichten, gäbe es auch keinen Anlass für eine Klage. Gerichte schreiben jedoch keine Tempolimits vor, sondern erinnern an verfassungsrechtliche Leitplanken.",
            lineEn:
              "Were a statute not violating fundamental-rights protection duties, there would be no cause for a lawsuit either. Courts, however, do not prescribe speed limits, but remind lawmakers of constitutional guardrails.",
          },
          {
            speaker: "Dr. Thomas Weiß",
            gender: "male",
            lineDe:
              "Dennoch entsteht ein gefährlicher Druck auf die Legislative: Werden Abgeordnete zu bloßen Vollzugsorganen richterlicher Prognosen, leidet am Ende das Vertrauen in demokratische Wahlen.",
            lineEn:
              "Nevertheless, dangerous pressure arises on the legislature: if lawmakers become mere execution organs of judicial forecasts, trust in democratic elections ultimately suffers.",
          },
          {
            speaker: "Prof. Dr. Beate Krug",
            gender: "female",
            lineDe:
              "Umgekehrt gilt dasselbe: Würde eine Generation die Lebensgrundlagen der nächsten schrankenlos verbrauchen, blieben künftige Parlamente de facto handlungsunfähig – Freiheit heute darf Freiheit morgen nicht ersticken.",
            lineEn:
              "Conversely, the same holds: were one generation to consume the existential foundations of the next without limit, future parliaments would remain de facto unable to act—freedom today must not suffocate freedom tomorrow.",
          },
          {
            speaker: "Dr. Thomas Weiß",
            gender: "male",
            lineDe:
              "Ein starkes Prinzip – solange Höchstgerichte sich streng darauf beschränken, den verfassungsrechtlichen Rahmen abzustecken, statt selbst Konjunktur- und Steuerpolitik zu betreiben.",
            lineEn:
              "A strong principle—as long as supreme courts strictly confine themselves to marking out the constitutional framework rather than conducting fiscal and economic policy themselves.",
          },
        ],
        questions: [
          {
            id: "c1-05-ls-h1",
            prompt: "What constitutional concern does Dr. Weiß raise at the start?",
            options: [
              "Court orders on emissions intrude on political priorities belonging to elected parliaments.",
              "Judges lack access to climate scientific reports.",
              "Lawsuits take too long to reach appellate panels.",
              "Environmental agencies receive excessive funding.",
            ],
            correctIndex: 0,
            evidenceQuote:
              "wenn Gerichte detaillierte Treibhausgasbudgets anmahnen, greifen sie in politische Prioritäten ein, die eigentlich vom gewählten Parlament verantwortet werden müssen.",
            explanation:
              "Weiß worries courts displace legislative accountability over policy trade-offs.",
          },
          {
            id: "c1-05-ls-h2",
            prompt: "How does Prof. Krug defend judicial intervention?",
            options: [
              "Courts replace traffic laws with direct decrees.",
              "Courts act only when statutes breach fundamental rights duties, enforcing guardrails rather than specific measures.",
              "Judges stand for national election every four years.",
              "Parliaments asked judges to draft tax policy.",
            ],
            correctIndex: 1,
            evidenceQuote:
              "Gerichte schreiben jedoch keine Tempolimits vor, sondern erinnern an verfassungsrechtliche Leitplanken.",
            explanation:
              "Krug distinguishes enforcing constitutional boundaries from prescribing specific regulations.",
          },
          {
            id: "c1-05-ls-h3",
            prompt: "What intergenerational argument does Prof. Krug advance?",
            options: [
              "Future citizens should vote in current elections.",
              "Constitutions must be rewritten every decade.",
              "Unchecked resource exhaustion today would paralyze future parliaments and suffocate tomorrow's freedom.",
              "Economic growth matters more than constitutional guardrails.",
            ],
            correctIndex: 2,
            evidenceQuote:
              "Würde eine Generation die Lebensgrundlagen der nächsten schrankenlos verbrauchen, blieben künftige Parlamente de facto handlungsunfähig – Freiheit heute darf Freiheit morgen nicht ersticken.",
            explanation:
              "Intergenerational justice preserves the material basis for future democratic freedom.",
          },
          {
            id: "c1-05-ls-h4",
            prompt: "On what condition does Dr. Weiß acknowledge Prof. Krug's principle?",
            options: [
              "If climate lawsuits are restricted to private corporations",
              "If parliament abolishes constitutional review",
              "If courts lower greenhouse-gas targets",
              "If supreme courts strictly limit themselves to setting constitutional boundaries without running fiscal policy",
            ],
            correctIndex: 3,
            evidenceQuote:
              "solange Höchstgerichte sich streng darauf beschränken, den verfassungsrechtlichen Rahmen abzustecken, statt selbst Konjunktur- und Steuerpolitik zu betreiben.",
            explanation:
              "He accepts constitutional guardrails provided courts refrain from detailed fiscal governance.",
          },
        ],
      },
    },
    writing: {
      easy: {
        tier: "easy",
        formatLabel: "Goethe C1 Schreiben · Kommunaler Maßnahmenvorschlag",
        scenarioEn:
          "Write a C1 policy proposal explaining how municipalities should transform sealed city districts into heat-resilient sponge neighborhoods.",
        promptDe:
          "Skizzieren Sie die Folgen stark versiegelter Innenstädte bei Extremwetter und schlagen Sie umsetzbare Maßnahmen vor, wie Kommunen Wohnquartiere klimaresilient umgestalten können.",
        requiredPoints: [
          {
            id: "c1-05-wr-e-p1",
            labelEn: "Explain dual hazard of sealed surfaces (heat & flooding)",
            keywordsDe: ["versiegel", "hitze", "starkregen", "asphalt"],
          },
          {
            id: "c1-05-wr-e-p2",
            labelEn: "Propose concrete sponge-city measures",
            keywordsDe: ["entsiegelung", "schwammstadt", "dachbegrünung", "bäume", "verdunst"],
          },
          {
            id: "c1-05-wr-e-p3",
            labelEn: "Address space conflicts & municipal financing",
            keywordsDe: ["kommune", "parkplätze", "fördermittel", "resilient"],
          },
        ],
        minWords: 120,
        maxWords: 195,
        targetConnectors: ["infolgedessen", "sodass", "allerdings", "folglich"],
        modelAnswerDe:
          "Angesichts häufigerer Hitzesommer geraten dicht bebaute Innenstädte zunehmend an ihre ökologischen Belastungsgrenzen. Versiegeln Kommunen weite Straßenräume mit dunklem Asphalt, speichert der Untergrund tagsüber immense Wärme; infolgedessen kühlen Wohnquartiere nachts kaum noch ab, sodass ältere und chronisch kranke Menschen erheblich unter Kreislaufbelastungen leiden. Zugleich kann Wasser bei plötzlichem Starkregen nicht versickern und überlastet regelmäßig die städtische Kanalisation. Abhilfe verspricht der gezielte Umbau nach dem Prinzip der Schwammstadt: Werden versiegelte Parkplätze reduziert, wasserdurchlässige Beläge verlegt sowie Dachbegrünung und schattige Bäume gefördert, verdunstet gespeichertes Regenwasser genau dann, wenn Kühlung am dringendsten gebraucht wird. Allerdings scheitern entsprechende Vorhaben häufig an knappen kommunalen Haushalten und harten Nutzungskonflikten um knappe Verkehrsflächen. Folglich sollte eine Kommune Pilotstraßen frühzeitig gemeinsam mit dem lokalen Gewerbe planen und auf verlässliche staatliche Fördermittel zurückgreifen, um Wohnviertel dauerhaft resilient zu gestalten.",
      },
      intermediate: {
        tier: "intermediate",
        formatLabel: "Goethe C1 Schreiben · Analytischer Fachbeitrag",
        scenarioEn:
          "Write a C1 report advocating binding circular-economy standards in public construction tenders.",
        promptDe:
          "Obwohl der Bausektor enorme Ressourcen verbraucht, werden Abbruchmaterialien meist nur minderwertig geschreddert. Analysieren Sie Hürden echter Kreislaufwirtschaft und begründen Sie verbindliche Quoten bei öffentlichen Bauvorhaben.",
        requiredPoints: [
          {
            id: "c1-05-wr-i-p1",
            labelEn: "Critique current downcycling & loss of embodied energy",
            keywordsDe: ["ressourcen", "graue energie", "kreislaufwirtschaft", "abbruch"],
          },
          {
            id: "c1-05-wr-i-p2",
            labelEn: "Identify warranty, certification & raw-material price barriers",
            keywordsDe: ["gewährleistung", "zertifizier", "materialpass", "primärrohstoff"],
          },
          {
            id: "c1-05-wr-i-p3",
            labelEn: "Argue for mandatory public circularity quotas",
            keywordsDe: ["verpflichten", "ausschreibung", "quote", "in kraft treten"],
          },
        ],
        minWords: 145,
        maxWords: 225,
        targetConnectors: ["solange", "hingegen", "deshalb", "demzufolge"],
        modelAnswerDe:
          "Obwohl die Bauwirtschaft weltweit gewaltige Mengen an primären Ressourcen verschlingt, dominiert in der täglichen Praxis nach wie vor lineares Wirtschaften. Wird ein bestehendes Gebäude vorschnell abgerissen, geht nicht nur die gesamte darin gebundene graue Energie verloren, sondern potenziell verwertbare Bauteile landen geschreddert als minderwertiger Füllstoff im Straßenbau. Echte Kreislaufwirtschaft hingegen setzt darauf, Tragelemente mechanisch lösbar zu verschrauben und sämtliche verbauten Stoffe lückenlos in einem digitalen Materialpass festzuhalten. Solange jedoch Primärrohstoffe wie Sand und Kies künstlich billig verfügbar bleiben und unklare Gewährleistungsregeln die Zertifizierung gebrauchter Stahlträger oder Ziegel verteuern, lohnt sich ein behutsamer selektiver Rückbau für private Firmen kaum. Deshalb genügt es keinesfalls, bloß auf freiwillige Selbstverpflichtungen der Branche zu hoffen. Demzufolge sollte der Gesetzgeber Bauherren bei Neubauten frühzeitig auf Rückbaubarkeit verpflichten und sicherstellen, dass verbindliche Quoten für geprüfte Recyclingbaustoffe in öffentlichen Ausschreibungen rasch in Kraft treten. Erst verlässliche Nachfrage im großen Maßstab senkt Prüfkosten spürbar und macht zirkuläres Bauen wettbewerbsfähig.",
      },
      hard: {
        tier: "hard",
        formatLabel: "Goethe C1 Schreiben · Rechts- und Umweltpolitische Erörterung",
        scenarioEn:
          "Write a rigorous Goethe C1 essay evaluating whether climate litigation against states strengthens constitutional protection or encroaches on parliamentary democracy.",
        promptDe:
          "Verfassungsgerichte verpflichten Staaten zunehmend zu ambitionierterem Klimaschutz. Stellen solche Klagen ein notwendiges Korrektiv zum Schutz künftiger Generationen dar oder gefährden sie die demokratische Gewaltenteilung?",
        requiredPoints: [
          {
            id: "c1-05-wr-h-p1",
            labelEn: "Present plaintiffs' intergenerational-freedom argument",
            keywordsDe: ["klagen", "generationen", "freiheitsrecht", "kipppunkt", "schutzpflicht"],
          },
          {
            id: "c1-05-wr-h-p2",
            labelEn: "Present critics' separation-of-powers objection",
            keywordsDe: ["gewaltenteilung", "parlament", "mandat", "legislative", "verteilung"],
          },
          {
            id: "c1-05-wr-h-p3",
            labelEn: "Synthesize ends vs means constitutional distinction",
            keywordsDe: ["leitplanken", "verpflichten", "ausgestaltung", "mittel"],
          },
        ],
        minWords: 170,
        maxWords: 255,
        targetConnectors: ["wenngleich", "andernfalls", "allerdings", "insofern"],
        modelAnswerDe:
          "Die Frage, wie weit gerichtliche Kontrolle in der Klimapolitik reichen darf, berührt unmittelbar das empfindliche Kernverhältnis von Grundrechtsschutz und demokratischer Selbstbestimmung. Einerseits gründen erfolgreiche Klimaklagen auf der verfassungsrechtlich überzeugenden Einsicht, dass kurzfristige Wahlzyklen Parlamente allzu oft dazu verleiten, schmerzhafte Reduktionslasten in spätere Jahrzehnte zu verschieben. Würde die Justiz hier keine intertemporalen Schutzpflichten anmahnen, könnten unumkehrbare ökologische Kipppunkte Tatsachen schaffen, welche die Freiheitsrechte künftiger Generationen unwiederbringlich beschneiden; andernfalls verliere Verfassungsrecht seinen zeitübergreifenden Schutzauftrag gegenüber heute noch nicht stimmberechtigten Bürgern. Wenngleich diese Begründung schwer wiegt, geben Kritiker berechtigt zu bedenken, dass Richterinnen weder über ein direktes demokratisches Mandat noch über das wirtschaftspolitische Instrumentarium verfügen, um gesellschaftliche Verteilungskonflikte im Detail auszutarieren. Allerdings verliert die Gewaltenteilung ihre Balance nur dort, wo Gerichte selbst konkrete Steuern, Tempolimits oder Subventionen vorschreiben würden. Insofern erweist sich eine klare Aufgabenverteilung zwischen verbindlichem Zweck und politischem Mittel als tragfähig: Höchstgerichte dürfen Gesetzgeber verbindlich auf verfassungsrechtliche Leitplanken und messbare Schutzziele verpflichten, müssen die konkrete Ausgestaltung der Maßnahmen aber strikt dem gewählten Parlament überlassen.",
      },
    },
    speaking: {
      easy: {
        tier: "easy",
        formatLabel: "Goethe C1 Sprechen · Strukturierter Kurzvortrag",
        scenarioEn:
          "Present practical steps municipalities can take to make urban neighborhoods resilient against heatwaves and flash floods.",
        promptDe:
          "Erläutern Sie, mit welchen Maßnahmen Städte Wohngebiete besser gegen Extremhitze und Starkregen wappnen können, und gehen Sie auf mögliche Konflikte ein.",
        cueCards: [
          "Probleme versiegelter Flächen in Innenstädten beschreiben",
          "Konkrete Elemente der Schwammstadt vorstellen",
          "Nutzungskonflikte (z. B. Parkplätze, Kosten) ansprechen",
        ],
        targetPhrases: [
          {
            labelEn: "Identify urban vulnerability",
            patternsDe: ["versiegeln städte zu viele flächen", "ein hauptproblem besteht darin", "besonders belastend wirkt sich"],
          },
          {
            labelEn: "Explain sponge-city principle",
            patternsDe: ["abhilfe schafft das prinzip", "entscheidend trägt dazu bei", "durch gezielte entsiegelung"],
          },
          {
            labelEn: "Address local resistance constructively",
            patternsDe: ["zwar regt sich anfangs oft widerstand", "wichtig ist deshalb ein dialog", "um akzeptanz zu gewinnen"],
          },
        ],
        minWords: 90,
        modelTranscriptDe:
          "Ich möchte heute vorstellen, wie unsere Städte resilienter gegen Sommerhitze und Starkregen werden können. Ein Hauptproblem besteht darin, dass dunkler Asphalt tagsüber enorme Hitze speichert und bei Unwettern kein Wasser aufnimmt. Abhilfe schafft das Prinzip der Schwammstadt: Durch gezielte Entsiegelung, begrünte Dächer und neue Stadtbäume kann Regenwasser im Boden versickern und an heißen Tagen kühlend verdunsten. Zwar regt sich anfangs oft Widerstand, wenn Parkplätze wegfallen und Umbauten Geld kosten. Außerdem zeigt die Erfahrung vieler Pilotprojekte meiner Meinung nach, dass schattige Plätze den Einzelhandel sogar beleben. Deshalb sollten Kommunen Bürger früh einbinden, um breite Zustimmung zu gewinnen.",
        partnerQuestionDe:
          "Wie lassen sich ältere Wohnviertel mit sehr engen Straßen begrünen, ohne dass Rettungsfahrzeuge behindert werden?",
      },
      intermediate: {
        tier: "intermediate",
        formatLabel: "Goethe C1 Sprechen · Nachhaltigkeitspolitischer Impuls",
        scenarioEn:
          "Argue for binding circular-economy requirements in public and commercial construction.",
        promptDe:
          "Begründen Sie, warum freiwillige Appelle in der Bauwirtschaft nicht ausreichen und weshalb verbindliche Vorgaben für Wiederverwendung nötig sind.",
        cueCards: [
          "Ökologisches Gewicht von grauer Energie erklären",
          "Wirtschaftliche Hürden (Preise, Haftung) benennen",
          "Nutzen von Materialpässen und Quoten darlegen",
        ],
        targetPhrases: [
          {
            labelEn: "Highlight embodied energy",
            patternsDe: ["oft unterschätzt wird die graue energie", "reißt man bestehende gebäude ab", "aus ressourcensicht ist es problematisch"],
          },
          {
            labelEn: "Explain market failure",
            patternsDe: ["solange primärrohstoffe künstlich billig bleiben", "ohne klare rahmenbedingungen", "aus betriebswirtschaftlicher sicht"],
          },
          {
            labelEn: "Advocate binding rules",
            patternsDe: ["verbindliche quoten würden", "erst gesetzliche leitplanken", "unverzichtbar erscheint mir deshalb"],
          },
        ],
        minWords: 105,
        modelTranscriptDe:
          "In der Bauwirtschaft entscheidet sich meiner Meinung nach ein enorm großer Teil unserer langfristigen Klimaziele. Oft unterschätzt wird die graue Energie, die bereits in stehenden Beton- und Stahlbauten steckt und beim vorschnellen Abriss unwiederbringlich verloren geht. Solange Primärrohstoffe künstlich billig bleiben und unklare Haftungsregeln geprüfte gebrauchte Bauteile wie Stahlträger oder Ziegel verteuern, setzen sich freiwillige Konzepte kaum durch. Zuerst muss der Umbau bestehender Gebäude klaren Vorrang vor Neubauten erhalten. Außerdem brauchen wir einheitliche digitale Materialpässe, damit wertvolle Elemente später sortenrein demontiert und weiterverwendet werden können. Unverzichtbar erscheint mir deshalb, dass öffentliche Ausschreibungen verbindliche Quoten für Recyclingbaustoffe vorschreiben, weil erst verlässliche Nachfrage wirtschaftliche Skaleneffekte auslöst und nachhaltige Innovationen spürbar beschleunigt.",
        partnerQuestionDe:
          "Wer trägt denn das Sicherheitsrisiko, falls ein wiederverwendeter Stahlträger aus einem älteren Gebäude nach zehn Jahren Schäden zeigt?",
      },
      hard: {
        tier: "hard",
        formatLabel: "Goethe C1 Sprechen · Verfassungspolitische Debatte",
        scenarioEn:
          "Defend a balanced C1 position on whether constitutional courts should enforce binding climate targets on elected governments.",
        promptDe:
          "Nehmen Sie Stellung zu der Kontroverse um Klimaklagen: Stützen Gerichtsurteile die Demokratie oder überschreiten Richter damit ihre Kompetenzen?",
        cueCards: [
          "Schutzpflicht gegenüber künftigen Generationen erläutern",
          "Einwand der Gewaltenteilung ernst nehmen",
          "Abgrenzung zwischen Zielvorgabe und Instrumentenwahl verteidigen",
        ],
        targetPhrases: [
          {
            labelEn: "Frame constitutional protection",
            patternsDe: ["verfassungsrechtlich betrachtet geht es darum", "auf dem spiel stehen hier", "gerade weil wahlperioden kurz sind"],
          },
          {
            labelEn: "Acknowledge separation of powers",
            patternsDe: ["berechtigt ist allerdings die warnung", "kritiker weisen zu recht darauf hin", "ernst zu nehmen ist der einwand"],
          },
          {
            labelEn: "Draw the boundary line",
            patternsDe: ["die entscheidende grenzlinie verläuft zwischen", "gerichte sollten ziele einfordern", "aufgabe des parlaments bleibt"],
          },
        ],
        minWords: 115,
        modelTranscriptDe:
          "Ich halte Klimaklagen in engen verfassungsrechtlichen Grenzen für ein legitimes und ausgesprochen wichtiges Korrektiv. Gerade weil Wahlperioden kurz sind, neigen Regierungen dazu, unpopuläre Einschnitte auf spätere Jahrzehnte zu vertagen und dadurch Freiheitsrechte junger Menschen faktisch auszuhöhlen. Berechtigt ist allerdings die Warnung, dass Richterinnen keine eigenen Gesetze schreiben dürfen, weil ihnen dafür schlicht das demokratische Mandat fehlt. Würde ein Gericht selbst Benzinpreise, Steuersätze oder konkrete Förderprogramme festlegen, entstünde tatsächlich ein problematischer Übergriff in die Gewaltenteilung. Die entscheidende Grenzlinie verläuft zwischen verbindlichen Verfassungszielen und konkreten politischen Mitteln. Aufgabe des Parlaments bleibt meiner Meinung nach immer die soziale und wirtschaftliche Ausgestaltung, während Gerichte lediglich sicherstellen, dass zugesagte Schutzpflichten nicht leerlaufen und langfristige Lebensgrundlagen für kommende Generationen wirksam bewahrt werden.",
        partnerQuestionDe:
          "Wie verlässlich können Richter eigentlich beurteilen, welche wissenschaftlichen Emissionspfade noch verfassungskonform sind?",
      },
    },
  },
  {
    id: "c1-06",
    level: "C1",
    order: 6,
    titleDe: "Recht, Medienmacht & Demokratie",
    titleEn: "Law, Media Power & Democracy",
    description: "Platform regulation, judicial independence, and disinformation resilience.",
    goetheFocus: "Objective source synthesis & nuanced counter-argumentation",
    vocab: [
      {
        id: "c1-06-v1",
        article: "die",
        word: "Instanz",
        plural: "die Instanzen",
        partOfSpeech: "Nomen",
        english: "judicial instance, authority",
        exampleDe:
          "Rechtsstaatliche Verfahren garantieren, dass Bürger belastende Entscheidungen vor einer unabhängigen Instanz anfechten können.",
        exampleEn:
          "Rule-of-law procedures guarantee that citizens can challenge burdensome rulings before an independent court instance.",
        clozeDe:
          "Nach dem Urteil des Landgerichts riefen die Kläger umgehend die nächsthöhere ___ an.",
        clozeAnswer: "Instanz",
      },
      {
        id: "c1-06-v2",
        article: "das",
        word: "Mandat",
        plural: "die Mandate",
        partOfSpeech: "Nomen",
        english: "mandate, political or institutional authority",
        exampleDe:
          "Private Plattformbetreiber besitzen kein demokratisches Mandat, willkürlich über die Grenzen zulässiger Debatten zu befinden.",
        exampleEn:
          "Private platform operators possess no democratic mandate to arbitrarily determine the boundaries of permissible debate.",
        clozeDe:
          "Die unabhängige Medienaufsicht erhielt ein klares gesetzliches ___, systemische Plattformrisiken zu prüfen.",
        clozeAnswer: "Mandat",
      },
      {
        id: "c1-06-v3",
        article: "die",
        word: "Sanktion",
        plural: "die Sanktionen",
        partOfSpeech: "Nomen",
        english: "sanction, statutory penalty",
        exampleDe:
          "Ohne spürbare finanzielle Sanktionen bleiben Transparenzpflichten gegenüber großen Tech-Konzernen häufig wirkungslos.",
        exampleEn:
          "Without noticeable financial sanctions, transparency duties toward major tech corporations often remain ineffective.",
        clozeDe:
          "Bei wiederholter Missachtung gerichtlicher Löschfristen droht dem Netzwerkbetreiber eine empfindliche ___.",
        clozeAnswer: "Sanktion",
      },
      {
        id: "c1-06-v4",
        article: "das",
        word: "Narrativ",
        plural: "die Narrative",
        partOfSpeech: "Nomen",
        english: "narrative, framing storyline",
        exampleDe:
          "Koordinierte Desinformationskampagnen verbreiten emotionale Narrative, um Vertrauen in Wahlen zu erschüttern.",
        exampleEn:
          "Coordinated disinformation campaigns spread emotional narratives to shake trust in elections.",
        clozeDe:
          "Widerlegt ein Faktencheck bloß eine einzelne Zahl, bleibt das zugrunde liegende ___ oft dennoch wirksam.",
        clozeAnswer: "Narrativ",
      },
      {
        id: "c1-06-v5",
        article: "",
        word: "untergraben",
        plural: "",
        partOfSpeech: "Verb",
        english: "to undermine, erode",
        exampleDe:
          "Politische Einflussnahme auf Richterernennungen kann das Vertrauen in die Justiz nachhaltig untergraben.",
        exampleEn:
          "Political interference in judicial appointments can sustainably undermine trust in the judiciary.",
        clozeDe:
          "Gezielte Falschmeldungen über Wahlhelfer sollen die Legitimität demokratischer Verfahren systematisch ___.",
        clozeAnswer: "untergraben",
      },
      {
        id: "c1-06-v6",
        article: "",
        word: "verifizieren",
        plural: "",
        partOfSpeech: "Verb",
        english: "to verify",
        exampleDe:
          "Seriöse Redaktionen verifizieren brisante Bilddokumente anhand mehrerer unabhängiger Quellen vor der Veröffentlichung.",
        exampleEn:
          "Reputable newsrooms verify sensitive visual documents using several independent sources before publication.",
        clozeDe:
          "Bei unklaren Eilmeldungen aus Krisengebieten lassen sich Augenzeugenvideos oft erst nach Stunden verlässlich ___.",
        clozeAnswer: "verifizieren",
      },
      {
        id: "c1-06-v7",
        article: "",
        word: "unantastbar",
        plural: "",
        partOfSpeech: "Adjektiv",
        english: "inviolable, sacrosanct",
        exampleDe:
          "Im Rechtsstaat bleibt die sachliche Unabhängigkeit der Gerichte gegenüber Weisungen der Exekutive unantastbar.",
        exampleEn:
          "In a state governed by the rule of law, the substantive independence of the courts from executive directives remains inviolable.",
        clozeDe:
          "Gemäß Verfassung gilt die Menschenwürde als höchster, rechtlich ___ Wert.",
        clozeAnswer: "unantastbar",
      },
      {
        id: "c1-06-v8",
        article: "",
        word: "Einspruch erheben",
        plural: "",
        partOfSpeech: "Ausdruck",
        english: "to lodge an objection, appeal formally",
        exampleDe:
          "Nutzerinnen müssen die Möglichkeit haben, gegen gesperrte Beiträge schnell und kostenfrei Einspruch zu erheben.",
        exampleEn:
          "Users must have the possibility to appeal rapidly and free of charge against blocked posts.",
        clozeDe:
          "Gegen eine fehlerhafte Kontosperrung kann jeder Betroffene innerhalb von vierzehn Tagen schriftlich ___.",
        clozeAnswer: "Einspruch erheben",
      },
    ],
    translations: [
      {
        id: "c1-06-tr-e1",
        tier: "easy",
        english:
          "According to a recent study, purely factual corrections rarely reach the same audience as viral falsehoods.",
        acceptedAnswers: [
          "Laut einer aktuellen Studie erreichen rein sachliche Richtigstellungen selten dasselbe Publikum wie virale Falschmeldungen.",
          "Einer aktuellen Studie zufolge erreichen rein faktische Korrekturen selten das gleiche Publikum wie virale Falschmeldungen.",
        ],
        grammarHint:
          "Attribute the finding neutrally using 'Laut einer aktuellen Studie' or '... zufolge'.",
        keyGrammarPoint: "Objective source attribution",
      },
      {
        id: "c1-06-tr-e2",
        tier: "easy",
        english:
          "Although strict deletion deadlines accelerate moderation, they simultaneously risk overblocking legal opinions.",
        acceptedAnswers: [
          "Zwar beschleunigen strenge Löschfristen die Moderation, jedoch riskieren sie zugleich eine Übersperrung legaler Meinungen.",
          "Obwohl strenge Löschfristen die Moderation beschleunigen, bergen sie gleichzeitig das Risiko der Löschung zulässiger Meinungen.",
        ],
        grammarHint:
          "Balance concession and contrast with 'zwar ..., jedoch ...' or 'obwohl'.",
        keyGrammarPoint: "Balanced concession ('zwar ... jedoch')",
      },
      {
        id: "c1-06-tr-e3",
        tier: "easy",
        english:
          "In the view of constitutional scholars, judicial independence must be protected against political pressure.",
        acceptedAnswers: [
          "Nach Auffassung von Verfassungsrechtlern muss die richterliche Unabhängigkeit vor politischem Druck geschützt werden.",
          "Nach Ansicht von Verfassungsrechtlerinnen muss die Unabhängigkeit der Justiz gegen politischen Druck abgesichert werden.",
        ],
        grammarHint:
          "Use 'Nach Auffassung von + Dativ Plural' and modal passive ('muss ... geschützt werden').",
        keyGrammarPoint: "Neutral academic attribution + modal passive",
      },
      {
        id: "c1-06-tr-i1",
        tier: "intermediate",
        english:
          "Against this argument, it must be objected that private platforms lack democratic legitimacy for censorship decisions.",
        acceptedAnswers: [
          "Dem ist entgegenzuhalten, dass privaten Plattformen für Zensurentscheidungen die demokratische Legitimation fehlt.",
          "Diesem Argument ist entgegenzuhalten, dass private Plattformbetreiber keine demokratische Legitimation für Zensur besitzen.",
        ],
        grammarHint:
          "Introduce a formal counter-argument with 'Dem ist entgegenzuhalten, dass ...'.",
        keyGrammarPoint: "Nuanced counter-argumentation ('Dem ist entgegenzuhalten')",
      },
      {
        id: "c1-06-tr-i2",
        tier: "intermediate",
        english:
          "Whereas traditional newsrooms remain bound by press law, algorithmic feeds primarily reward emotional outrage.",
        acceptedAnswers: [
          "Während klassische Redaktionen an das Presserecht gebunden bleiben, belohnen algorithmische Feeds vor allem emotionale Empörung.",
          "Während traditionelle Redaktionen dem Presserecht unterliegen, begünstigen algorithmische Feeds in erster Linie emotionale Empörung.",
        ],
        grammarHint:
          "Set up an analytical contrast between two media logics with 'während'.",
        keyGrammarPoint: "Contrastive media synthesis ('während')",
      },
      {
        id: "c1-06-tr-i3",
        tier: "intermediate",
        english:
          "The report concedes that sanctions deter violations; nevertheless, preventive media literacy remains indispensable.",
        acceptedAnswers: [
          "Der Bericht räumt ein, dass Sanktionen vor Verstößen abschrecken; gleichwohl bleibt präventive Medienkompetenz unverzichtbar.",
          "Der Bericht gesteht zu, dass Sanktionen Regelverstöße eindämmen; dennoch bleibt vorbeugende Medienkompetenz unentbehrlich.",
        ],
        grammarHint:
          "Combine concessive 'einräumen' with the high-register adversative connector 'gleichwohl'.",
        keyGrammarPoint: "Concessive synthesis ('einräumen' + 'gleichwohl')",
      },
      {
        id: "c1-06-tr-h1",
        tier: "hard",
        english:
          "While proponents argue that binding oversight protects users, critics point out that vague definitions invite state abuse.",
        acceptedAnswers: [
          "Während Befürworter argumentieren, verbindliche Aufsicht schütze Nutzer, verweisen Kritiker darauf, dass vage Definitionen staatlichem Missbrauch Vorschub leisten.",
          "Während einerseits betont wird, eine verbindliche Aufsicht schütze die Nutzer, wenden Kritiker andererseits ein, unbestimmte Begriffe begünstigten staatlichen Missbrauch.",
        ],
        grammarHint:
          "Synthesize both sides neutrally in a single sentence with Konjunktiv I ('schütze', 'begünstigten').",
        keyGrammarPoint: "Dual-source synthesis with Konjunktiv I",
      },
      {
        id: "c1-06-tr-h2",
        tier: "hard",
        english:
          "Even though public broadcasting enjoys broad legal safeguards, its legitimacy still depends on demonstrable impartiality.",
        acceptedAnswers: [
          "Wenngleich der öffentlich-rechtliche Rundfunk weitreichenden Rechtsschutz genießt, hängt seine Legitimität dennoch von nachweisbarer Unparteilichkeit ab.",
          "Wenngleich der öffentlich-rechtliche Rundfunk umfassend rechtlich abgesichert ist, beruht seine Legitimität gleichwohl auf erkennbarer Überparteilichkeit.",
        ],
        grammarHint:
          "Use 'wenngleich' in the subordinate clause paired with 'dennoch' or 'gleichwohl' in the main clause.",
        keyGrammarPoint: "Concessive 'wenngleich' + nuanced qualification",
      },
      {
        id: "c1-06-tr-h3",
        tier: "hard",
        english:
          "Notwithstanding the urgency of curbing disinformation, freedom of expression must remain intact as the cornerstone of democracy.",
        acceptedAnswers: [
          "Unbeschadet der Dringlichkeit, Desinformation einzudämmen, muss die Meinungsfreiheit als Grundpfeiler der Demokratie unangetastet bleiben.",
          "Ungeachtet der Dringlichkeit, Desinformation zurückzudrängen, muss die Meinungsfreiheit als Fundament der Demokratie unantastbar bleiben.",
        ],
        grammarHint:
          "Open with the legal-register genitive preposition 'unbeschadet + Genitiv' plus extended infinitive.",
        keyGrammarPoint: "Juridical-academic synthesis ('unbeschadet + Genitiv')",
      },
    ],
    reading: {
      easy: {
        tier: "easy",
        formatLabel: "Goethe C1 Lesen · Medienrechts-Überblick",
        title: "Plattformregulierung zwischen Meinungsfreiheit und Sorgfaltspflicht",
        passage:
          "Soziale Netzwerke prägen heute maßgeblich, welche politischen Nachrichten Millionen Bürgerinnen wahrnehmen. Lange Zeit beanspruchten große Plattformkonzerne den Status rein technischer Vermittler, die für rechtswidrige Hassrede oder strafbare Betrügereien ihrer Nutzerschaft kaum haftbar seien. Mit neueren europäischen Regelwerken wie dem Gesetz über digitale Dienste verschiebt sich diese Logik deutlich: Sehr große Plattformen müssen nun systemische Risiken etwa für Wahlen prüfen, illegale Inhalte zügig entfernen und Transparenz über ihre Empfehlungsalgorithmen schaffen. Bei Verstößen drohen empfindliche finanzielle Sanktionen. Bürgerrechtsorganisationen begrüßen zwar stärkere Rechenschaftspflichten, mahnen jedoch vor voreiligem Overblocking. Fürchten Konzerne hohe Bußgelder, könnten sie aus Vorsicht auch scharfe, aber vollkommen legale Regierungskritik löschen. Entscheidend für demokratische Plattformregulierung sind daher verlässliche Einspruchsverfahren, bei denen Betroffene Sperrungen durch unabhängige Schlichtungsstellen überprüfen lassen können.",
        questions: [
          {
            id: "c1-06-rd-e1",
            prompt: "How did major social platforms historically defend themselves against content liability?",
            options: [
              "They claimed to be purely technical intermediaries not liable for illegal user posts.",
              "They voluntarily submitted every post to state judges.",
              "They refused to accept advertising revenue.",
              "They operated exclusively as non-profit public utilities.",
            ],
            correctIndex: 0,
            evidenceQuote:
              "Lange Zeit beanspruchten große Plattformkonzerne den Status rein technischer Vermittler, die für rechtswidrige Hassrede oder strafbare Betrügereien ihrer Nutzerschaft kaum haftbar seien.",
            explanation:
              "Platforms relied on intermediary immunity to limit liability.",
          },
          {
            id: "c1-06-rd-e2",
            prompt: "What core shift do recent European platform rules introduce?",
            options: [
              "Banning political journalism on video networks",
              "Requiring large platforms to assess systemic risks, remove illegal content promptly, and explain recommenders",
              "Replacing algorithm feeds with chronological paper newsletters",
              "Transferring ownership of private networks to ministries",
            ],
            correctIndex: 1,
            evidenceQuote:
              "Sehr große Plattformen müssen nun systemische Risiken etwa für Wahlen prüfen, illegale Inhalte zügig entfernen und Transparenz über ihre Empfehlungsalgorithmen schaffen.",
            explanation:
              "New regulation imposes systemic risk audits, takedown duties, and algorithmic transparency.",
          },
          {
            id: "c1-06-rd-e3",
            prompt: "Why do civil-rights advocates warn of 'overblocking'?",
            options: [
              "Users might receive too many search results.",
              "Small blogs could gain unfair market share.",
              "Fearing heavy fines, platforms might delete lawful yet sharp criticism out of caution.",
              "Independent courts could run out of server space.",
            ],
            correctIndex: 2,
            evidenceQuote:
              "Fürchten Konzerne hohe Bußgelder, könnten sie aus Vorsicht auch scharfe, aber vollkommen legale Regierungskritik löschen.",
            explanation:
              "Risk of high penalties incentivizes cautious deletion of protected speech.",
          },
          {
            id: "c1-06-rd-e4",
            prompt: "What institutional safeguard does the conclusion identify as crucial?",
            options: [
              "Eliminating fines for tech giants",
              "Permitting anonymous mass reporting without review",
              "Delegating appeals solely to automated chatbots",
              "Reliable appeal mechanisms allowing independent dispute bodies to review removals",
            ],
            correctIndex: 3,
            evidenceQuote:
              "Entscheidend für demokratische Plattformregulierung sind daher verlässliche Einspruchsverfahren, bei denen Betroffene Sperrungen durch unabhängige Schlichtungsstellen überprüfen lassen können.",
            explanation:
              "Independent appeal and redress channels protect legal expression against erroneous takedowns.",
          },
        ],
      },
      intermediate: {
        tier: "intermediate",
        formatLabel: "Goethe C1 Lesen · Verfassungspolitische Analyse",
        title: "Richterliche Unabhängigkeit als verletzliches Fundament des Rechtsstaats",
        passage:
          "Eine Demokratie erschöpft sich keineswegs in regelmäßigen Mehrheitsentscheidungen; sie bedarf ebenso einer unabhängigen Justiz, die Verfassungsrechte auch gegen den Willen amtierender Regierungen durchsetzt. In der politischen Praxis zeigt sich allerdings, wie fragil diese institutionelle Gewaltenteilung bleiben kann, sofern Ernennungs-, Beförderungs- oder Disziplinarverfahren für Richterinnen und Richter nicht hinreichend gegen parteipolitischen Zugriff abgeschirmt sind. Wo eine Parlamentsmehrheit allein über Verfassungsrichterposten bestimmt oder Justizministerien Staatsanwaltschaften Einzelfallweisungen erteilen dürfen, droht selbst bei formal gültigen Gesetzen eine schleichende Aushöhlung des Rechtsschutzes. Verteidiger exekutiver Mitwirkung wenden zwar ein, Gerichte benötigten zumindest indirekte demokratische Rückbindung, um keine abgehobene Juristenkaste zu bilden. Dem lässt sich jedoch entgegenhalten, dass pluralistisch besetzte Richterwahlausschüsse mit qualifizierten Zweidrittelmehrheiten beide Prinzipien versöhnen: Sie sichern demokratische Legitimation durch breiten Konsens und verhindern gleichzeitig einseitige parteipolitische Vereinnahmung.",
        questions: [
          {
            id: "c1-06-rd-i1",
            prompt: "Why does democracy require an independent judiciary beyond majority elections?",
            options: [
              "To enforce constitutional rights even against sitting governments",
              "To draft annual fiscal budgets for ministries",
              "To select parliamentary candidates before votes",
              "To shorten legislative sessions during emergencies",
            ],
            correctIndex: 0,
            evidenceQuote:
              "sie bedarf ebenso einer unabhängigen Justiz, die Verfassungsrechte auch gegen den Willen amtierender Regierungen durchsetzt.",
            explanation:
              "Courts uphold constitutional protections when majorities threaten minority or basic rights.",
          },
          {
            id: "c1-06-rd-i2",
            prompt: "Where does institutional vulnerability emerge even while laws remain formally intact?",
            options: [
              "When court buildings undergo architectural renovation",
              "When judicial appointments, promotions, or prosecution directives lack safeguards against partisan control",
              "When citizens read trial transcripts online",
              "When appellate verdicts are published annually",
            ],
            correctIndex: 1,
            evidenceQuote:
              "sofern Ernennungs-, Beförderungs- oder Disziplinarverfahren für Richterinnen und Richter nicht hinreichend gegen parteipolitischen Zugriff abgeschirmt sind.",
            explanation:
              "Partisan capture of appointments and prosecutorial instructions erodes rule-of-law safeguards.",
          },
          {
            id: "c1-06-rd-i3",
            prompt: "What argument do proponents of executive involvement advance?",
            options: [
              "That judges should serve lifelong inherited terms",
              "That prosecutors should ignore parliamentary laws",
              "That courts need indirect democratic linkage to avoid becoming an unaccountable judicial caste",
              "That two-thirds majorities violate constitutional law",
            ],
            correctIndex: 2,
            evidenceQuote:
              "Verteidiger exekutiver Mitwirkung wenden zwar ein, Gerichte benötigten zumindest indirekte demokratische Rückbindung, um keine abgehobene Juristenkaste zu bilden.",
            explanation:
              "Proponents cite democratic accountability so the judiciary does not become self-selecting and detached.",
          },
          {
            id: "c1-06-rd-i4",
            prompt: "How do pluralistic selection committees with two-thirds majorities resolve the tension?",
            options: [
              "They eliminate parliamentary votes completely.",
              "They transfer court funding to private foundations.",
              "They give sitting ministers unilateral veto power.",
              "They combine broad democratic consensus with protection against one-sided partisan capture.",
            ],
            correctIndex: 3,
            evidenceQuote:
              "Sie sichern demokratische Legitimation durch breiten Konsens und verhindern gleichzeitig einseitige parteipolitische Vereinnahmung.",
            explanation:
              "Supermajority cross-party consensus prevents single-party domination while preserving democratic grounding.",
          },
        ],
      },
      hard: {
        tier: "hard",
        formatLabel: "Goethe C1 Lesen · Mediensoziologische Studie",
        title: "Desinformation und epistemisches Vertrauen: Warum bloße Faktenchecks nicht reichen",
        passage:
          "Lange galt die Hoffnung, gezielte Falschbehauptungen ließen sich im digitalen Raum schlicht durch rasches Nachliefern korrekter Fakten entkräften. Empirische Kommunikationsstudien dämpfen diesen Optimismus inzwischen deutlich. Zwar korrigieren verifizierte Gegendarstellungen bei aufgeschlossenen Leserinnen punktuelle Irrtümer, doch scheitern sie häufig genau dort, wo Desinformation längst Teil sozialer Gruppenidentität geworden ist. Algorithmische Empfehlungssysteme verstärken zudem emotional aufgeladene Empörungsbeiträge weitaus stärker als nüchterne Einordnungen, sodass das falsche Narrativ oft ein Vielfaches jener Reichweite erzielt, die eine spätere Richtigstellung je gewinnt. Hinzu kommt ein paradoxer Nebeneffekt: Dauerhafte Konfrontation mit widersprüchlichen Behauptungen zielt bei manchen Kampagnen gar nicht darauf ab, eine bestimmte Lüge glaubhaft zu machen, sondern Vertrauen in jede verlässliche Informationsinstanz pauschal zu zersetzen. Wirksame Gegenstrategien setzen deshalb früher an – etwa durch sogenanntes Pre-Bunking in Bildungseinrichtungen, das typische Manipulationstricks offenlegt, sowie durch wirtschaftlich unabhängigen Lokaljournalismus, der greifbare Verlässlichkeit vor Ort verankert.",
        questions: [
          {
            id: "c1-06-rd-h1",
            prompt: "Why do factual corrections often fall short against entrenched disinformation?",
            options: [
              "They struggle once falsehoods become tied to social group identity and lag far behind viral emotional reach.",
              "Fact-checkers refuse to publish online links.",
              "Readers prefer reading long academic footnotes.",
              "Algorithms automatically block neutral news agencies.",
            ],
            correctIndex: 0,
            evidenceQuote:
              "doch scheitern sie häufig genau dort, wo Desinformation längst Teil sozialer Gruppenidentität geworden ist. Algorithmische Empfehlungssysteme verstärken zudem emotional aufgeladene Empörungsbeiträge weitaus stärker als nüchterne Einordnungen",
            explanation:
              "Identity-driven reception and algorithmic amplification of outrage limit post-hoc fact-checks.",
          },
          {
            id: "c1-06-rd-h2",
            prompt: "What paradoxical objective do some disinformation campaigns pursue?",
            options: [
              "Increasing voter turnout in local elections",
              "Eroding general trust in any reliable source of information rather than convincing people of one specific lie",
              "Promoting independent local newspaper subscriptions",
              "Training citizens in statistical verification",
            ],
            correctIndex: 1,
            evidenceQuote:
              "sondern Vertrauen in jede verlässliche Informationsinstanz pauschal zu zersetzen.",
            explanation:
              "Flooding discourse with contradictions breeds cynicism toward all epistemic institutions.",
          },
          {
            id: "c1-06-rd-h3",
            prompt: "How does 'pre-bunking' work according to the study?",
            options: [
              "By censoring controversial terms prior to elections",
              "By subsidizing viral outrage accounts",
              "By exposing typical manipulation techniques early in educational settings",
              "By banning anonymous comments worldwide",
            ],
            correctIndex: 2,
            evidenceQuote:
              "etwa durch sogenanntes Pre-Bunking in Bildungseinrichtungen, das typische Manipulationstricks offenlegt",
            explanation:
              "Pre-bunking inoculates audiences proactively by teaching how manipulative framing operates.",
          },
          {
            id: "c1-06-rd-h4",
            prompt: "What role does independent local journalism play in counter-strategies?",
            options: [
              "It automates viral recommendation engines.",
              "It replaces national constitutional courts.",
              "It restricts internet access during crises.",
              "It anchors tangible trustworthiness and accountability within communities.",
            ],
            correctIndex: 3,
            evidenceQuote:
              "sowie durch wirtschaftlich unabhängigen Lokaljournalismus, der greifbare Verlässlichkeit vor Ort verankert.",
            explanation:
              "Strong local reporting restores lived trust in verifiable reporting.",
          },
        ],
      },
    },
    listening: {
      easy: {
        tier: "easy",
        formatLabel: "Goethe C1 Hören · Medienrechts-Interview",
        title: "Haftung und Einspruchsrechte bei sozialen Plattformen",
        contextEn:
          "Journalist Sarah Wolf interviews media-law specialist Dr. Felix Hartmann on European digital platform regulation.",
        maxReplays: 2,
        dialogue: [
          {
            speaker: "Sarah Wolf",
            gender: "female",
            lineDe:
              "Herr Dr. Hartmann, soziale Netzwerke müssen illegale Inhalte heute rascher löschen als früher. Greift der Staat damit gefährlich in die Meinungsfreiheit ein?",
            lineEn:
              "Dr. Hartmann, social networks today have to delete illegal content faster than before. Is the state thereby dangerously interfering with freedom of expression?",
          },
          {
            speaker: "Dr. Felix Hartmann",
            gender: "male",
            lineDe:
              "Entscheidend ist die Unterscheidung: Der Staat verpflichtet Plattformen auf die Durchsetzung ohnehin geltender Strafgesetze, etwa bei konkreten Morddrohungen oder Betrug – nicht auf das Verbot unbequemer Meinungen.",
            lineEn:
              "The crucial distinction is this: the state obligates platforms to enforce criminal laws that apply anyway, such as concrete death threats or fraud—not to ban inconvenient opinions.",
          },
          {
            speaker: "Sarah Wolf",
            gender: "female",
            lineDe:
              "Dennoch befürchten Kritiker, Algorithmen könnten aus Angst vor Sanktionen versehentlich auch harmlose Satire blockieren.",
            lineEn:
              "Nevertheless, critics fear algorithms might accidentally block harmless satire too out of fear of sanctions.",
          },
          {
            speaker: "Dr. Felix Hartmann",
            gender: "male",
            lineDe:
              "Dieses Risiko des Overblockings besteht tatsächlich. Genau deshalb schreibt das Gesetz vor, dass gesperrte Nutzerinnen einfach Einspruch erheben und eine menschliche Nachprüfung verlangen können.",
            lineEn:
              "That risk of overblocking does indeed exist. Precisely for that reason, the law stipulates that blocked users can easily lodge an appeal and demand human review.",
          },
          {
            speaker: "Sarah Wolf",
            gender: "female",
            lineDe:
              "Rechtsschutz gegen fehlerhafte Löschungen wird also genauso wichtig wie schnelles Eingreifen gegen strafbare Hetze.",
            lineEn:
              "Legal protection against erroneous deletions thus becomes just as important as swift action against criminal incitement.",
          },
        ],
        questions: [
          {
            id: "c1-06-ls-e1",
            prompt: "How does Dr. Hartmann address concerns about state censorship?",
            options: [
              "Rules enforce existing criminal laws (threats, fraud) rather than banning inconvenient views.",
              "The state delegates all criminal courts to private companies.",
              "Social platforms are prohibited from deleting any user post.",
              "Satire is classified as a criminal offense.",
            ],
            correctIndex: 0,
            evidenceQuote:
              "Der Staat verpflichtet Plattformen auf die Durchsetzung ohnehin geltender Strafgesetze, etwa bei konkreten Morddrohungen oder Betrug – nicht auf das Verbot unbequemer Meinungen.",
            explanation:
              "Platform duties target already unlawful acts, not political dissent.",
          },
          {
            id: "c1-06-ls-e2",
            prompt: "What risk does Sarah Wolf raise regarding automated moderation?",
            options: [
              "Algorithms charge fees for posting comedy.",
              "Fearing sanctions, algorithms could accidentally block harmless satire.",
              "Criminal threats might be promoted automatically.",
              "Users stop reading legal disclaimers.",
            ],
            correctIndex: 1,
            evidenceQuote:
              "Algorithmen könnten aus Angst vor Sanktionen versehentlich auch harmlose Satire blockieren.",
            explanation:
              "She highlights accidental overblocking of lawful expression like satire.",
          },
          {
            id: "c1-06-ls-e3",
            prompt: "What statutory safeguard counters erroneous blocking according to Dr. Hartmann?",
            options: [
              "Abolishing financial sanctions for platforms",
              "Requiring police approval before every post",
              "Easy appeal rights allowing blocked users to request human review",
              "Banning automated filtering entirely",
            ],
            correctIndex: 2,
            evidenceQuote:
              "dass gesperrte Nutzerinnen einfach Einspruch erheben und eine menschliche Nachprüfung verlangen können.",
            explanation:
              "Accessible appeal procedures with human review protect users against mistakes.",
          },
          {
            id: "c1-06-ls-e4",
            prompt: "What dual balance does Sarah Wolf emphasize in closing?",
            options: [
              "Higher advertising revenues vs fewer users",
              "Slower internet speeds vs lower taxes",
              "Private privacy vs public journalism",
              "Redress against wrongful removals alongside swift action against unlawful incitement",
            ],
            correctIndex: 3,
            evidenceQuote:
              "Rechtsschutz gegen fehlerhafte Löschungen wird also genauso wichtig wie schnelles Eingreifen gegen strafbare Hetze.",
            explanation:
              "Both effective enforcement and procedural safeguards must operate together.",
          },
        ],
      },
      intermediate: {
        tier: "intermediate",
        formatLabel: "Goethe C1 Hören · Verfassungssymposium",
        title: "Wie sichert man die Unabhängigkeit der Justiz dauerhaft ab?",
        contextEn:
          "Moderator Kerstin Paul chairs a symposium with appellate judge Dr. Anna Seidel and law professor Dr. Oliver Lenz.",
        maxReplays: 2,
        dialogue: [
          {
            speaker: "Kerstin Paul",
            gender: "female",
            lineDe:
              "Frau Dr. Seidel, vielerorts galten Gerichte lange als unantastbar – bis einzelne Regierungen begannen, Besetzungsregeln mit knappen Mehrheiten zu ändern. Wie verwundbar ist der Rechtsstaat?",
            lineEn:
              "Dr. Seidel, in many places courts were long considered sacrosanct—until certain governments began altering appointment rules with narrow majorities. How vulnerable is the rule of law?",
          },
          {
            speaker: "Dr. Anna Seidel",
            gender: "female",
            lineDe:
              "Verwundbarer, als viele dachten. Solange Richterernennungen oder Altersgrenzen durch einfache Gesetze verschoben werden können, genügt eine einzige Legislaturperiode für tiefgreifende Eingriffe.",
            lineEn:
              "More vulnerable than many thought. As long as judicial appointments or retirement ages can be shifted by ordinary statutes, a single legislative term suffices for profound interference.",
          },
          {
            speaker: "Prof. Dr. Oliver Lenz",
            gender: "male",
            lineDe:
              "Deshalb fordern Verfassungsrechtler zu Recht, zentrale Garantien – wie qualifizierte Mehrheiten bei der Richterwahl – direkt im Verfassungsrang zu verankern.",
            lineEn:
              "That is why constitutional scholars rightly demand anchoring central guarantees—such as supermajorities in judicial elections—directly at constitutional rank.",
          },
          {
            speaker: "Kerstin Paul",
            gender: "female",
            lineDe:
              "Birgt eine Zweidrittelmehrheit nicht aber das Risiko gegenseitiger Blockaden bei polarisierten Parlamenten?",
            lineEn:
              "Does a two-thirds majority not carry the risk of mutual deadlocks in polarized parliaments, though?",
          },
          {
            speaker: "Prof. Dr. Oliver Lenz",
            gender: "male",
            lineDe:
              "Diese Gefahr lässt sich durch kluge Ersatzmechanismen entschärfen, etwa indem nach einer Frist unabhängige Juristenräte Vorschlagslisten vorlegen, statt das Amt verwaist zu lassen.",
            lineEn:
              "That danger can be defused through clever fallback mechanisms, for instance having independent judicial councils submit nominee lists after a deadline rather than leaving the bench vacant.",
          },
          {
            speaker: "Dr. Anna Seidel",
            gender: "female",
            lineDe:
              "Vor allem aber schützt keine Paragrafenarchitektur allein die Justiz, wenn nicht auch Öffentlichkeit und Presse jeden Eingriff wachsam benennen.",
            lineEn:
              "Above all, however, no statutory architecture alone protects the judiciary unless the public and the press also vigilantly call out every interference.",
          },
        ],
        questions: [
          {
            id: "c1-06-ls-i1",
            prompt: "Why does Dr. Seidel view the judiciary as surprisingly vulnerable?",
            options: [
              "Where appointments or retirement ages sit in ordinary statutes, a narrow majority can alter them in one term.",
              "Judges lack sufficient salaries to remain impartial.",
              "Constitutional courts have no authority over criminal cases.",
              "European treaties forbid long judicial terms.",
            ],
            correctIndex: 0,
            evidenceQuote:
              "Solange Richterernennungen oder Altersgrenzen durch einfache Gesetze verschoben werden können, genügt eine einzige Legislaturperiode für tiefgreifende Eingriffe.",
            explanation:
              "Simple-majority statutory rules allow rapid structural packing or forced retirements.",
          },
          {
            id: "c1-06-ls-i2",
            prompt: "What structural safeguard does Prof. Lenz advocate?",
            options: [
              "Giving justice ministers direct appointment power",
              "Anchoring judicial-selection supermajorities directly in the constitution",
              "Replacing supreme courts with popular juries",
              "Shortening judicial terms to two years",
            ],
            correctIndex: 1,
            evidenceQuote:
              "zentrale Garantien – wie qualifizierte Mehrheiten bei der Richterwahl – direkt im Verfassungsrang zu verankern.",
            explanation:
              "Constitutional entrenchment prevents ordinary majorities from rewriting selection rules.",
          },
          {
            id: "c1-06-ls-i3",
            prompt: "How does Prof. Lenz propose preventing two-thirds majority deadlocks?",
            options: [
              "By lowering the threshold to 40% after one week",
              "By leaving vacancies empty until the next election",
              "Through fallback rules where independent judicial councils propose candidates after a deadline",
              "By allowing the executive branch to appoint temporary judges freely",
            ],
            correctIndex: 2,
            evidenceQuote:
              "indem nach einer Frist unabhängige Juristenräte Vorschlagslisten vorlegen, statt das Amt verwaist zu lassen.",
            explanation:
              "Time-bound deadlock breakers prevent vacant benches without restoring partisan domination.",
          },
          {
            id: "c1-06-ls-i4",
            prompt: "What vital external condition does Dr. Seidel add at the end?",
            options: [
              "Strict secrecy around parliamentary debates",
              "Eliminating media reporting on ongoing trials",
              "Automated monitoring of court budgets",
              "An attentive public and press calling out political interference",
            ],
            correctIndex: 3,
            evidenceQuote:
              "wenn nicht auch Öffentlichkeit und Presse jeden Eingriff wachsam benennen.",
            explanation:
              "Institutional rules rely on civic vigilance and free media scrutiny to endure.",
          },
        ],
      },
      hard: {
        tier: "hard",
        formatLabel: "Goethe C1 Hören · Podiumsdiskussion",
        title: "Demokratische Resilienz gegen organisierte Desinformation",
        contextEn:
          "Media sociologist Dr. Nadine Roth and investigative journalist Stefan Becker debate effective responses to algorithmic disinformation.",
        maxReplays: 2,
        dialogue: [
          {
            speaker: "Stefan Becker",
            gender: "male",
            lineDe:
              "Frau Dr. Roth, unsere Redaktion hat monatelang akribisch Falschmeldungen über Wahlmanipulationen verifiziert und widerlegt – dennoch teilten Tausende weiterhin das ursprüngliche Gerücht. Woran scheitert Aufklärung?",
            lineEn:
              "Dr. Roth, our newsroom spent months meticulously verifying and refuting false reports about election tampering—yet thousands kept sharing the original rumor. Why does enlightenment fail?",
          },
          {
            speaker: "Dr. Nadine Roth",
            gender: "female",
            lineDe:
              "Reine Nachkorrekturen unterschätzen die Dynamik emotionaler Zugehörigkeit. Wer ein Narrativ teilt, weil es seine Ablehnung gegenüber Institutionen bestätigt, lässt sich durch eine nachträgliche Fußnote kaum umstimmen.",
            lineEn:
              "Pure post-hoc corrections underestimate the dynamics of emotional belonging. Someone sharing a narrative because it confirms their rejection of institutions can hardly be swayed by a belated footnote.",
          },
          {
            speaker: "Stefan Becker",
            gender: "male",
            lineDe:
              "Sollte Journalismus also auf aufwendige Faktenchecks verzichten, weil sie nur noch bereits Überzeugte erreichen?",
            lineEn:
              "Should journalism therefore abandon costly fact-checks because they only reach those already convinced?",
          },
          {
            speaker: "Dr. Nadine Roth",
            gender: "female",
            lineDe:
              "Keineswegs – für unentschlossene Leserinnen und als historische Dokumentation bleiben sie unerlässlich. Aber ergänzend müssen wir zeigen, wie Manipulateure typischerweise mit verkürzten Zitaten und künstlicher Empörung arbeiten.",
            lineEn:
              "Not at all—for undecided readers and as historical documentation they remain indispensable. Yet additionally we must show how manipulators typically operate with truncated quotes and artificial outrage.",
          },
          {
            speaker: "Stefan Becker",
            gender: "male",
            lineDe:
              "Hinzu kommt wohl die Rolle der Plattformarchitektur: Solange Algorithmen Spaltung belohnen, kämpfen Qualitätsmedien gegen strukturellen Gegenwind.",
            lineEn:
              "Added to that, presumably, is the role of platform architecture: as long as algorithms reward division, quality media fight against structural headwinds.",
          },
          {
            speaker: "Dr. Nadine Roth",
            gender: "female",
            lineDe:
              "Exakt. Demokratische Resilienz entsteht erst aus dem Zusammenspiel von Transparenzpflichten für Empfehlungssysteme, starkem Lokaljournalismus und früher Medienbildung.",
            lineEn:
              "Exactly. Democratic resilience arises only from the interplay of transparency duties for recommender systems, strong local journalism, and early media education.",
          },
        ],
        questions: [
          {
            id: "c1-06-ls-h1",
            prompt: "Why do factual refutations fail with deeply polarized users according to Dr. Roth?",
            options: [
              "Sharing narratives signals group identity and confirms pre-existing institutional distrust.",
              "Newsrooms publish corrections only in printed archives.",
              "Fact-checkers use overly simple vocabulary.",
              "Users cannot open links on mobile phones.",
            ],
            correctIndex: 0,
            evidenceQuote:
              "Wer ein Narrativ teilt, weil es seine Ablehnung gegenüber Institutionen bestätigt, lässt sich durch eine nachträgliche Fußnote kaum umstimmen.",
            explanation:
              "When narratives fulfill emotional/identity needs, isolated factual rebuttals lose leverage.",
          },
          {
            id: "c1-06-ls-h2",
            prompt: "Why does Dr. Roth still defend keeping fact-checking units?",
            options: [
              "Because they generate huge viral ad profits",
              "Because they guide undecided citizens and preserve a reliable factual record",
              "Because platforms require every newsroom to run one",
              "Because they replace school history curricula",
            ],
            correctIndex: 1,
            evidenceQuote:
              "für unentschlossene Leserinnen und als historische Dokumentation bleiben sie unerlässlich.",
            explanation:
              "Fact-checks remain vital for the undecided middle and public accountability.",
          },
          {
            id: "c1-06-ls-h3",
            prompt: "What structural obstacle does Stefan Becker point out?",
            options: [
              "Lack of investigative reporters in capitals",
              "Declining broadband access in cities",
              "Recommender algorithms structurally rewarding outrage and polarization",
              "Copyright laws blocking video verification",
            ],
            correctIndex: 2,
            evidenceQuote:
              "Solange Algorithmen Spaltung belohnen, kämpfen Qualitätsmedien gegen strukturellen Gegenwind.",
            explanation:
              "Engagement-driven algorithms amplify divisive outrage over careful reporting.",
          },
          {
            id: "c1-06-ls-h4",
            prompt: "Which three elements together create democratic resilience in Dr. Roth's conclusion?",
            options: [
              "State censorship, anonymous voting, and platform bans",
              "Press subsidies, slower publishing, and private chats",
              "Mandatory identity cards, news paywalls, and AI bots",
              "Recommender transparency, strong local journalism, and early media literacy",
            ],
            correctIndex: 3,
            evidenceQuote:
              "Demokratische Resilienz entsteht erst aus dem Zusammenspiel von Transparenzpflichten für Empfehlungssysteme, starkem Lokaljournalismus und früher Medienbildung.",
            explanation:
              "Regulation, trusted local media, and educational inoculation mutually reinforce resilience.",
          },
        ],
      },
    },
    writing: {
      easy: {
        tier: "easy",
        formatLabel: "Goethe C1 Schreiben · Abwägende Stellungnahme",
        scenarioEn:
          "Write a balanced C1 commentary on social-media platform liability, weighing swift takedowns against free-expression safeguards.",
        promptDe:
          "Gesetzliche Vorgaben verpflichten Online-Plattformen dazu, rechtswidrige Inhalte zügig zu löschen. Wägen Sie den Schutz vor Hetze gegen die Gefahr des Overblockings ab und benennen Sie notwendige Schutzmechanismen.",
        requiredPoints: [
          {
            id: "c1-06-wr-e-p1",
            labelEn: "Explain duty to curb unlawful hate speech & fraud",
            keywordsDe: ["rechtswidrig", "sanktion", "sorgfaltspflicht", "plattform"],
          },
          {
            id: "c1-06-wr-e-p2",
            labelEn: "Warn of overblocking lawful speech",
            keywordsDe: ["overblocking", "meinungsfreiheit", "kritik", "vorsicht"],
          },
          {
            id: "c1-06-wr-e-p3",
            labelEn: "Require accessible appeals & independent review",
            keywordsDe: ["einspruch", "schlichtungsstelle", "überprüfung", "instanz"],
          },
        ],
        minWords: 120,
        maxWords: 195,
        targetConnectors: ["zwar", "allerdings", "demgegenüber", "deshalb"],
        modelAnswerDe:
          "Angesichts der enormen Reichweite sozialer Netzwerke ist die Debatte über klare Sorgfaltspflichten für Plattformbetreiber hochaktuell. Zwar leuchtet ein, dass globale Tech-Konzerne nicht länger als unbeteiligte technische Durchlaufstellen auftreten dürfen, wenn strafbare Morddrohungen oder koordinierte Betrügereien massenhaft verbreitet werden. Drohen bei Untätigkeit jedoch empfindliche finanzielle Sanktionen, reagieren Betreiber häufig übermäßig vorsichtig. Allerdings entsteht genau dadurch die reale Gefahr des sogenannten Overblockings: Automatisierte Filter könnten scharfe politische Kritik oder zugespitzte gesellschaftliche Satire vorsorglich entfernen, womit die Meinungsfreiheit indirekt erheblich beschnitten würde. Demgegenüber bedarf wirksame Regulierung eindeutiger prozeduraler Gegengewichte. Deshalb müssen betroffene Nutzerinnen gegen gesperrte Beiträge schnell Einspruch erheben dürfen und Anspruch auf eine zügige menschliche Nachprüfung vor einer unabhängigen Schlichtungsstelle als neuer Kontrollinstanz erhalten. Nur wenn Rechtsdurchsetzung gegen rechtswidrige Hetze und verlässlicher Schutz legaler Debatten ineinandergreifen, bleibt digitale Öffentlichkeit demokratisch belastbar.",
      },
      intermediate: {
        tier: "intermediate",
        formatLabel: "Goethe C1 Schreiben · Objektive Quellensynthese",
        scenarioEn:
          "Synthesize two contrasting approaches to countering online disinformation and propose an integrated democratic strategy.",
        promptDe:
          "Während einige Medienexperten vor allem auf rasche Faktenchecks setzen, betonen andere die strukturelle Macht von Empfehlungsalgorithmen und sozialer Identität. Fassen Sie beide Positionen zusammen und entwickeln Sie eine differenzierte Gegenstrategie.",
        requiredPoints: [
          {
            id: "c1-06-wr-i-p1",
            labelEn: "Summarize role and limits of fact-checking",
            keywordsDe: ["faktencheck", "verifizier", "narrativ", "identität"],
          },
          {
            id: "c1-06-wr-i-p2",
            labelEn: "Highlight algorithmic amplification of outrage",
            keywordsDe: ["algorithm", "empörung", "reichweite", "plattform"],
          },
          {
            id: "c1-06-wr-i-p3",
            labelEn: "Propose combined literacy, transparency & local media",
            keywordsDe: ["pre-bunking", "medienkompetenz", "lokaljournalismus", "transparenz"],
          },
        ],
        minWords: 145,
        maxWords: 225,
        targetConnectors: ["während", "demgegenüber", "gleichwohl", "insofern"],
        modelAnswerDe:
          "In der Kommunikationswissenschaft wird gegenwärtig kontrovers diskutiert, wie demokratische Gesellschaften organisierter digitaler Desinformation im Netz wirksam begegnen können. Während klassische Aufklärungsstrategien vor allem darauf setzen, nachweisliche Falschbehauptungen redaktionell sorgfältig zu verifizieren und möglichst zügig durch Fakten zu widerlegen, zeigen neuere empirische Studien enge Grenzen dieser Methode auf. Demgegenüber verweisen Medienforscherinnen zu Recht darauf, dass sachliche Richtigstellungen selten jene enorme Reichweite und emotionale Durchschlagskraft erzielen, mit der algorithmische Empfehlungssysteme empörungsgetriebene Narrative auf jeder großen Plattform belohnen; zudem prallen faktische Korrekturen oft wirkungslos ab, sobald Gerüchte längst Teil politischer Gruppenidentität geworden sind. Gleichwohl wäre es verfehlt, auf akribische Faktenchecks zu verzichten, da sie für unentschlossene Bürgerinnen und die verlässliche historische Dokumentation unverzichtbar bleiben. Insofern überzeugt allein ein mehrstufiger Ansatz: Neben verbindlichen Transparenzpflichten für Empfehlungsalgorithmen bedarf es vorbeugender Medienkompetenz durch Pre-Bunking in Schulen sowie wirtschaftlich gestärktem Lokaljournalismus, um gesellschaftliches Vertrauen in verlässliche Informationsquellen nachhaltig abzusichern.",
      },
      hard: {
        tier: "hard",
        formatLabel: "Goethe C1 Schreiben · Verfassungsrechtlicher Diskursbeitrag",
        scenarioEn:
          "Write a comprehensive Goethe C1 essay examining how constitutional democracies safeguard judicial independence and pluralistic public media against partisan capture.",
        promptDe:
          "Unabhängige Gerichte und freie Medien bilden zentrale Pfeiler demokratischer Kontrolle, geraten jedoch zunehmend unter politischen und ökonomischen Druck. Analysieren Sie strukturelle Schwachstellen und begründen Sie institutionelle Schutzmechanismen.",
        requiredPoints: [
          {
            id: "c1-06-wr-h-p1",
            labelEn: "Diagnose vulnerability of judicial appointments to narrow majorities",
            keywordsDe: ["unabhängigkeit", "justiz", "ernennung", "mehrheit", "untergraben"],
          },
          {
            id: "c1-06-wr-h-p2",
            labelEn: "Address counter-argument on democratic linkage",
            keywordsDe: ["legitimation", "entgegenzuhalten", "zweidrittel", "konsens"],
          },
          {
            id: "c1-06-wr-h-p3",
            labelEn: "Connect constitutional safeguards with media plurality",
            keywordsDe: ["medien", "öffentlichkeit", "unantastbar", "gewaltenteilung"],
          },
        ],
        minWords: 170,
        maxWords: 255,
        targetConnectors: ["wenngleich", "dem ist entgegenzuhalten", "gleichwohl", "demzufolge"],
        modelAnswerDe:
          "Dass demokratische Verfassungen sich keineswegs allein durch regelmäßige Mehrheitswahlen tragen, sondern auf einer stabilen und wehrhaften Gewaltenteilung beruhen, tritt in politischen Krisenzeiten besonders deutlich hervor. Wenngleich gewählte Regierungen einen berechtigten Gestaltungsanspruch besitzen, zeigen jüngere internationale Entwicklungen erschreckend klar, wie rasch knappe parlamentarische Mehrheiten die sachliche Unabhängigkeit der Justiz untergraben können, sobald zentrale Ernennungsregeln, Altersgrenzen von Richterinnen oder Disziplinarverfahren lediglich einfachgesetzlich geschützt sind. Verteidiger politischer Mitsprache wenden zwar ein, Gerichte benötigten zumindest indirekte demokratische Rückbindung, um nicht als abgehobene, jeder Kontrolle entzogene Juristenkaste zu agieren. Dem ist entgegenzuhalten, dass qualifizierte Zweidrittelmehrheiten bei der Richterwahl sowie pluralistisch besetzte Vorschlagskommissionen diese demokratische Legitimation gerade durch breiten überparteilichen Konsens herstellen, ohne einseitige parteipolitische Vereinnahmung zuzulassen. Gleichwohl schützt selbst die ausgefeilteste Verfassungsnorm unabhängige Gerichte auf Dauer kaum, wenn keine kritische öffentliche Debatte politische Übergriffe frühzeitig sichtbar macht. Demzufolge gehören verfassungsrechtlich abgesicherte Justizstandards, klare Fristen gegen Wahlblockaden und eine vielfältige, wirtschaftlich unabhängige Medienlandschaft untrennbar zusammen, damit grundrechtliche Schranken für sämtliche amtierende Regierungen dauerhaft unantastbar bleiben.",
      },
    },
    speaking: {
      easy: {
        tier: "easy",
        formatLabel: "Goethe C1 Sprechen · Abwägender Kurzvortrag",
        scenarioEn:
          "Deliver a clear C1 talk weighing swift removal of illegal content on social platforms against protection from overblocking.",
        promptDe:
          "Stellen Sie Vor- und Nachteile gesetzlicher Löschpflichten für soziale Netzwerke dar und erklären Sie, welche Rechte Nutzerinnen brauchen.",
        cueCards: [
          "Warum unregulierte Plattformen Risiken bergen",
          "Gefahr der vorsorglichen Löschung legaler Kritik (Overblocking)",
          "Rolle von Transparenz und Einspruchsverfahren",
        ],
        targetPhrases: [
          {
            labelEn: "Present the regulatory aim",
            patternsDe: ["ausgangspunkt der regulierung ist", "auf der einen seite verhindert", "gesetzliche sorgfaltspflichten sollen"],
          },
          {
            labelEn: "Contrast with speech risk",
            patternsDe: ["dem steht allerdings das risiko gegenüber", "problematisch wird diese entwicklung", "zugleich darf nicht übersehen werden"],
          },
          {
            labelEn: "Demand procedural fairness",
            patternsDe: ["deshalb braucht es zwingend", "unverzichtbar sind faire verfahren", "entscheidend bleibt ein unabhängiges"],
          },
        ],
        minWords: 90,
        modelTranscriptDe:
          "Ich möchte heute beleuchten, wie sich wirksame Plattformregulierung sinnvoll mit der verfassungsmäßigen Meinungsfreiheit vereinbaren lässt. Gesetzliche Sorgfaltspflichten sollen verhindern, dass strafbare Drohungen oder systematischer Betrug ungestört enorme Reichweite gewinnen. Dem steht allerdings das Risiko gegenüber, dass Tech-Konzerne aus Angst vor hohen Sanktionen vorsorglich auch zulässige politische Kritik oder zugespitzte Satire sperren. Deshalb braucht es zwingend niederschwellige und kostenfreie Einspruchsrechte, damit betroffene Bürgerinnen eine menschliche Prüfung verlangen und Fehler rasch korrigiert werden können. Außerdem müssen Empfehlungsalgorithmen meiner Meinung nach deutlich nachvollziehbarer gestaltet werden, und unabhängige Schlichtungsstellen sollten umstrittene Sperrungen zügig sowie unbürokratisch klären.",
        partnerQuestionDe:
          "Wie sollen kleine Online-Foren solche aufwendigen menschlichen Prüfverfahren finanziell stemmen, ohne vom Markt verdrängt zu werden?",
      },
      intermediate: {
        tier: "intermediate",
        formatLabel: "Goethe C1 Sprechen · Mediengesellschaftliche Analyse",
        scenarioEn:
          "Explain why long-term media literacy and local reporting matter more against disinformation than isolated fact-checks.",
        promptDe:
          "Erläutern Sie, weshalb klassische Faktenchecks allein gegen Desinformation nicht genügen und welche Gegenmaßnahmen wirksamer greifen.",
        cueCards: [
          "Grenzen nachträglicher Richtigstellungen erklären",
          "Einfluss emotionaler Algorithmen darstellen",
          "Vorbeugende Medienbildung und Lokaljournalismus bewerten",
        ],
        targetPhrases: [
          {
            labelEn: "Qualify fact-check impact",
            patternsDe: ["so verdienstvoll faktenchecks auch sind", "empfindliche grenzen zeigen sich", "nachträgliche korrekturen stoßen an grenzen"],
          },
          {
            labelEn: "Critique platform incentives",
            patternsDe: ["verschärft wird diese dynamik durch", "entscheidend prägen algorithmen", "hinzu kommt die logik"],
          },
          {
            labelEn: "Highlight structural prevention",
            patternsDe: ["langfristig wirksamer erscheint mir", "nachhaltige widerstandskraft entsteht erst", "entscheidend setzt deshalb"],
          },
        ],
        minWords: 105,
        modelTranscriptDe:
          "In der gesellschaftlichen Diskussion über Desinformation halte ich eine realistische Sichtweise für dringend nötig. So verdienstvoll Faktenchecks auch sind, stoßen sie bei stark polarisierten Gruppen schnell an Grenzen, weil Menschen emotionale Narrative oft zur Bestätigung ihrer sozialen Identität teilen. Verschärft wird diese Dynamik durch Empfehlungsalgorithmen, die Empörung systematisch weiter verbreiten als ruhige fachliche Einordnungen. Langfristig wirksamer erscheint mir deshalb eine kluge Kombination aus schulischer Medienbildung und starkem Lokaljournalismus. Zuerst sollten junge Menschen lernen, typische Manipulationstricks wie verkürzte Zitate frühzeitig zu durchschauen, und außerdem müssen unabhängige Redaktionen vor Ort verlässlich arbeiten können. Nur so wächst meiner Meinung nach echtes Vertrauen, weil Verlässlichkeit im Alltag direkt erfahrbar bleibt.",
        partnerQuestionDe:
          "Wie lässt sich schulische Medienbildung aktuell halten, wenn sich Plattformformate und KI-Manipulationen alle paar Monate verändern?",
      },
      hard: {
        tier: "hard",
        formatLabel: "Goethe C1 Sprechen · Rechtsstaatliche Verteidigung",
        scenarioEn:
          "Defend institutional safeguards protecting courts against partisan interference in an exam debate.",
        promptDe:
          "Verteidigen Sie in der Prüfungsdiskussion konkrete Verfassungsmechanismen, die Gerichte gegen politische Einflussnahme absichern, und gehen Sie auf den Einwand mangelnder demokratischer Kontrolle ein.",
        cueCards: [
          "Schutzbedürftigkeit richterlicher Unabhängigkeit begründen",
          "Spannungsfeld zwischen Unabhängigkeit und demokratischer Legitimation auflösen",
          "Rolle von Öffentlichkeit und Verfassungsrang betonen",
        ],
        targetPhrases: [
          {
            labelEn: "Refute unchecked majoritarianism",
            patternsDe: ["demokratie reduziert sich nicht auf", "ein häufiger irrtum besteht darin", "gegen bloße mehrheitswillkür"],
          },
          {
            labelEn: "Address accountability objection",
            patternsDe: ["der einwand mangelnder kontrolle greift", "zweifelsohne brauchen gerichte", "diesem bedenken lässt sich begegnen"],
          },
          {
            labelEn: "Defend supermajority safeguards",
            patternsDe: ["gerade qualifizierte mehrheiten", "verfassungsrechtlich abgesichert", "nur auf diesem weg bleibt"],
          },
        ],
        minWords: 115,
        modelTranscriptDe:
          "Ich möchte darlegen, warum eine starke Verankerung richterlicher Unabhängigkeit die Demokratie nicht schwächt, sondern überhaupt erst schützt. Demokratie reduziert sich nicht auf wechselnde knappe Parlamentsmehrheiten, weil Minderheiten und Grundrechte gerade dann geschützt bleiben müssen, wenn politische Konflikte akut eskalieren. Zweifelsohne brauchen Gerichte eine demokratische Rückbindung, damit keine abgeschottete Juristenkaste entsteht. Diesem Bedenken lässt sich wirksam begegnen, indem Ernennungsregeln verfassungsrechtlich abgesichert werden und qualifizierte Zweidrittelmehrheiten bei der Richterwahl einen breiten überparteilichen Konsens erzwingen. Außerdem könnten unabhängige Juristenräte bei politischen Blockaden feste Fristen setzen und Vorschlagslisten vorlegen, und deshalb bliebe sowohl die Handlungsfähigkeit der Gerichte als auch das Vertrauen der Bevölkerung meiner Meinung nach dauerhaft gewahrt. Letztlich sichern erst freie Medien und verfassungsfeste Verfahren gemeinsam den demokratischen Rechtsstaat.",
        partnerQuestionDe:
          "Wie reagiert eine Verfassungsordnung, wenn selbst eine Zweidrittelmehrheit eine unabhängige Gerichtsbarkeit abzubauen versucht?",
      },
    },
  },
  {
    id: "c1-capstone",
    level: "C1",
    order: 7,
    titleDe: "Goethe C1 Prüfungssimulation",
    titleEn: "C1 Capstone Mock Exam",
    description: "Full C1 academic synthesis & structured debate exam.",
    goetheFocus: "Integrated C1 exam mastery (≥ 85% unlocks C2)",
    isCapstone: true,
    vocab: [
      {
        id: "c1-capstone-v1",
        article: "die",
        word: "Synthese",
        plural: "die Synthesen",
        partOfSpeech: "Nomen",
        english: "synthesis (integration of competing positions)",
        exampleDe:
          "Im ersten Prüfungsteil gelingt eine überzeugende Synthese erst dann, wenn beide Quelltexte fair gewichtet werden.",
        exampleEn:
          "In the first exam section, a convincing synthesis succeeds only when both source texts are weighed fairly.",
        clozeDe:
          "Statt bloßer Zusammenfassung verlangt der akademische Aufsatz eine eigenständige ___ gegensätzlicher Thesen.",
        clozeAnswer: "Synthese",
      },
      {
        id: "c1-capstone-v2",
        article: "der",
        word: "Konsens",
        plural: "die Konsense",
        partOfSpeech: "Nomen",
        english: "consensus",
        exampleDe:
          "Ein tragfähiger gesellschaftlicher Konsens entsteht selten durch Verbote, sondern durch transparente Interessenabwägung.",
        exampleEn:
          "A durable social consensus rarely emerges through bans, but rather through transparent balancing of interests.",
        clozeDe:
          "Trotz heftiger Kontroversen in Detailfragen zeichnete sich beim Abschlussplenum ein breiter ___ ab.",
        clozeAnswer: "Konsens",
      },
      {
        id: "c1-capstone-v3",
        article: "die",
        word: "Perspektive",
        plural: "die Perspektiven",
        partOfSpeech: "Nomen",
        english: "perspective, outlook",
        exampleDe:
          "Erst der Wechsel zwischen ökonomischer und ethischer Perspektive legt verborgene Zielkonflikte offen.",
        exampleEn:
          "Only shifting between an economic and an ethical perspective exposes hidden conflicts of objectives.",
        clozeDe:
          "Aus langfristiger ___ überwiegen die Vorteile präventiver Bildungsinvestitionen bei Weitem.",
        clozeAnswer: "Perspektive",
      },
      {
        id: "c1-capstone-v4",
        article: "das",
        word: "Postulat",
        plural: "die Postulate",
        partOfSpeech: "Nomen",
        english: "postulate, fundamental normative demand",
        exampleDe:
          "Das Postulat nach Gleichbehandlung vor dem Gesetz verlangt nachprüfbare Kriterien in der Verwaltung.",
        exampleEn:
          "The postulate of equal treatment before the law demands verifiable criteria in public administration.",
        clozeDe:
          "Wissenschaftliche Redlichkeit bleibt ein unverrückbares ___ jeder seriösen Politikberatung.",
        clozeAnswer: "Postulat",
      },
      {
        id: "c1-capstone-v5",
        article: "",
        word: "relativieren",
        plural: "",
        partOfSpeech: "Verb",
        english: "to qualify, put into perspective",
        exampleDe:
          "Neuere Langzeitstudien relativieren die anfängliche Euphorie über reine Online-Lernformate erheblich.",
        exampleEn:
          "Recent long-term studies considerably qualify the initial euphoria over purely online learning formats.",
        clozeDe:
          "Regionale Ausnahmen sollten den strukturellen Befund zwar nicht aufheben, wohl aber behutsam ___.",
        clozeAnswer: "relativieren",
      },
      {
        id: "c1-capstone-v6",
        article: "",
        word: "legitimieren",
        plural: "",
        partOfSpeech: "Verb",
        english: "to legitimize",
        exampleDe:
          "Einschneidende Umweltauflagen lassen sich demokratisch nur durch nachvollziehbare Begründungen legitimieren.",
        exampleEn:
          "Far-reaching environmental mandates can only be legitimized democratically through comprehensible justifications.",
        clozeDe:
          "Ohne faire Beteiligung Betroffener lassen sich tiefgreifende Reformen auf Dauer kaum ___.",
        clozeAnswer: "legitimieren",
      },
      {
        id: "c1-capstone-v7",
        article: "",
        word: "ambivalent",
        plural: "",
        partOfSpeech: "Adjektiv",
        english: "ambivalent",
        exampleDe:
          "Die Bilanz beschleunigter Digitalisierung fällt in der Arbeitswelt spürbar ambivalent aus.",
        exampleEn:
          "The record of accelerated digitalization in the world of work turns out noticeably ambivalent.",
        clozeDe:
          "Viele Bürgerinnen bewerten automatisierte Entscheidungshilfen ausgesprochen ___, da Nutzen und Kontrollverlust nahe beieinanderliegen.",
        clozeAnswer: "ambivalent",
      },
      {
        id: "c1-capstone-v8",
        article: "",
        word: "außer Frage stehen",
        plural: "",
        partOfSpeech: "Ausdruck",
        english: "to be beyond question, indisputable",
        exampleDe:
          "Dass unabhängige Forschung frei von wirtschaftlicher Einflussnahme bleiben muss, dürfte außer Frage stehen.",
        exampleEn:
          "That independent research must remain free from commercial interference ought to be beyond question.",
        clozeDe:
          "Angesichts klarer Messdaten dürfte die Dringlichkeit kommunaler Hitzevorsorge heute ___.",
        clozeAnswer: "außer Frage stehen",
      },
    ],
    translations: [
      {
        id: "c1-capstone-tr-e1",
        tier: "easy",
        english:
          "As a result of overlapping crises, governments are forced to weigh short-term relief against long-term reforms.",
        acceptedAnswers: [
          "Infolge überlappender Krisen sind Regierungen gezwungen, kurzfristige Entlastungen gegen langfristige Reformen abzuwägen.",
          "Aufgrund sich überlappender Krisen sehen sich Regierungen gezwungen, kurzfristige Entlastung gegen langfristige Reformen abzuwägen.",
        ],
        grammarHint:
          "Use 'infolge + Genitiv' for formal causal nominalization and 'abwägen gegen'.",
        keyGrammarPoint: "Causal nominalization ('infolge + Genitiv')",
      },
      {
        id: "c1-capstone-tr-e2",
        tier: "easy",
        english:
          "Public trust is likely to erode whenever expert recommendations are presented without transparent caveats.",
        acceptedAnswers: [
          "Das öffentliche Vertrauen dürfte erodieren, sobald Expertenempfehlungen ohne transparente Vorbehalte präsentiert werden.",
          "Öffentliches Vertrauen dürfte schwinden, wenn Empfehlungen von Fachleuten ohne transparente Einschränkungen dargestellt werden.",
        ],
        grammarHint:
          "Use epistemic 'dürfte' combined with a passive subordinate clause.",
        keyGrammarPoint: "Epistemic 'dürfte' + formal passive",
      },
      {
        id: "c1-capstone-tr-e3",
        tier: "easy",
        english:
          "The committee's statement, whose laconic tone surprised observers, called for immediate regulatory action.",
        acceptedAnswers: [
          "Die Erklärung des Ausschusses, deren lakonischer Tonfall Beobachter überraschte, forderte sofortiges regulatorisches Handeln.",
          "Die Stellungnahme des Gremiums, deren lakonischer Ton Beobachter überraschte, verlangte umgehendes Handeln des Gesetzgebers.",
        ],
        grammarHint:
          "Match the feminine genitive relative pronoun 'deren' to 'die Erklärung / die Stellungnahme'.",
        keyGrammarPoint: "Genitive relative clause ('deren')",
      },
      {
        id: "c1-capstone-tr-i1",
        tier: "intermediate",
        english:
          "The report emphasizes that technological efficiency could neither replace democratic legitimacy nor resolve distributional conflicts.",
        acceptedAnswers: [
          "Der Bericht betont, technische Effizienz könne weder demokratische Legitimation ersetzen noch Verteilungskonflikte lösen.",
          "Der Bericht hebt hervor, dass technologische Effizienz weder demokratische Legitimation ersetzen noch Verteilungskonflikte lösen könne.",
        ],
        grammarHint:
          "Use Konjunktiv I ('könne') paired with the two-part negation 'weder ... noch'.",
        keyGrammarPoint: "Konjunktiv I + 'weder ... noch'",
      },
      {
        id: "c1-capstone-tr-i2",
        tier: "intermediate",
        english:
          "The infrastructure projects delayed by years of licensing disputes are now hitting municipal budgets all the harder.",
        acceptedAnswers: [
          "Die durch jahrelange Genehmigungsstreitigkeiten verzögerten Infrastrukturprojekte schlagen nun in kommunalen Haushalten umso härter zu Buche.",
          "Die durch jahrelange Genehmigungsverfahren verzögerten Infrastrukturprojekte belasten nun die kommunalen Haushalte umso stärker.",
        ],
        grammarHint:
          "Embed the causal agent inside an extended Partizip II attribute before 'Infrastrukturprojekte'.",
        keyGrammarPoint: "Extended Partizip II attribute + comparative 'umso'",
      },
      {
        id: "c1-capstone-tr-i3",
        tier: "intermediate",
        english:
          "Admittedly, digital platforms facilitate civic participation; nonetheless, algorithmic polarization threatens shared public debate.",
        acceptedAnswers: [
          "Zwar erleichtern digitale Plattformen bürgerschaftliche Teilhabe; gleichwohl gefährdet algorithmische Polarisierung eine gemeinsame öffentliche Debatte.",
          "Digitalplattformen erleichtern zwar zivilgesellschaftliche Teilhabe, gleichwohl bedroht algorithmische Polarisierung die gemeinsame Öffentlichkeit.",
        ],
        grammarHint:
          "Balance two halves of a discursive claim using 'zwar ...; gleichwohl ...'.",
        keyGrammarPoint: "Nuanced concession ('zwar ... gleichwohl')",
      },
      {
        id: "c1-capstone-tr-h1",
        tier: "hard",
        english:
          "Were democracies to neglect local journalism and civic education, even strict platform laws would scarcely halt public alienation.",
        acceptedAnswers: [
          "Vernachlässigten Demokratien Lokaljournalismus und politische Bildung, dürften selbst strenge Plattformgesetze die öffentliche Entfremdung kaum aufhalten.",
          "Würden Demokratien den Lokaljournalismus und die politische Bildung vernachlässigen, könnten selbst scharfe Plattformgesetze die Entfremdung kaum stoppen.",
        ],
        grammarHint:
          "Use a V1 Konjunktiv II conditional without 'wenn' and nuanced 'selbst + noun'.",
        keyGrammarPoint: "V1 conditional + Konjunktiv II synthesis",
      },
      {
        id: "c1-capstone-tr-h2",
        tier: "hard",
        english:
          "Regardless of short-term cyclical fluctuations, the transition driven by climate litigation and demographic change remains irreversible.",
        acceptedAnswers: [
          "Ungeachtet kurzfristiger konjunktureller Schwankungen bleibt der durch Klimaklagen und demografischen Wandel vorangetriebene Umbau unumkehrbar.",
          "Dessen ungeachtet bleibt der durch Klimaklagen und demografischen Wandel ausgelöste Wandel trotz kurzfristiger Konjunkturschwankungen unumkehrbar.",
        ],
        grammarHint:
          "Combine 'ungeachtet + Genitiv' with a complex extended Partizip II attribute ('der durch ... vorangetriebene Umbau').",
        keyGrammarPoint: "Nominal concession + nested Partizip II attribute",
      },
      {
        id: "c1-capstone-tr-h3",
        tier: "hard",
        english:
          "Even though empirical evidence can guide political compromises, it ought never to relieve parliaments of their duty to weigh conflicting values.",
        acceptedAnswers: [
          "Wenngleich empirische Evidenz politische Kompromisse leiten kann, dürfte sie Parlamente doch niemals von der Pflicht entbinden, widerstreitende Werte abzuwägen.",
          "So sehr empirische Erkenntnisse politische Kompromisse orientieren mögen, dürfen sie Parlamente dennoch nie von der Pflicht befreien, konkurrierende Werte abzuwägen.",
        ],
        grammarHint:
          "Use 'wenngleich' (or 'so sehr ... auch mögen') paired with modal particle 'doch' and an extended infinitive clause.",
        keyGrammarPoint: "Integrated C1 concession + modal particle + infinitive clause",
      },
    ],
    reading: {
      easy: {
        tier: "easy",
        formatLabel: "Goethe C1 Prüfungssimulation · Lesen Teil 1",
        title: "Wissenschaftsjournalismus zwischen Zuspitzung und differenzierter Einordnung",
        passage:
          "In Zeiten komplexer Krisen – von neuen KI-Modellen bis zu wirtschaftlichen Umbrüchen – erwarten Bürgerinnen und Bürger von Fachmedien rasche Orientierung. Gleichzeitig geraten Redaktionen unter massiven Klickdruck, der vorläufige Studienresultate oft zu endgültigen Sensationen zuspitzt. Aus Sicht seriöser Wissenschaftskommunikation birgt diese Vereinfachung jedoch ein erhebliches Glaubwürdigkeitsrisiko: Muss ein voreilig als Durchbruch gefeierter Befund wenige Monate später durch Folgedaten relativiert werden, entsteht beim Publikum rasch der Eindruck beliebiger Expertenmeinungen. Hochwertiger Journalismus zeichnet sich hingegen dadurch aus, Unsicherheiten offen zu benennen, Stichprobengrößen einzuordnen und konkurrierende Deutungen fair nebeneinanderzustellen. Zwar fordern differenzierte Berichte vom Leser mehr Geduld als zugespitzte Schlagzeilen, doch dürfte genau diese Transparenz langfristig die einzige verlässliche Grundlage sein, um gesellschaftliches Vertrauen in evidenzbasierte Debatten zu bewahren.",
        questions: [
          {
            id: "c1-capstone-rd-e1",
            prompt: "What risk arises when newsrooms turn preliminary findings into sensational headlines?",
            options: [
              "Later revisions make audiences perceive scientific expertise as arbitrary.",
              "Universities stop publishing academic studies.",
              "Click counts immediately drop to zero.",
              "Journalists lose access to public libraries.",
            ],
            correctIndex: 0,
            evidenceQuote:
              "Muss ein voreilig als Durchbruch gefeierter Befund wenige Monate später durch Folgedaten relativiert werden, entsteht beim Publikum rasch der Eindruck beliebiger Expertenmeinungen.",
            explanation:
              "Overstated preliminary claims damage credibility when subsequent data qualifies them.",
          },
          {
            id: "c1-capstone-rd-e2",
            prompt: "Which journalistic practices characterize high-quality science reporting?",
            options: [
              "Hiding sample sizes to improve readability",
              "Stating uncertainties openly, contextualizing sample sizes, and presenting rival interpretations fairly",
              "Publishing only consensus results older than ten years",
              "Replacing expert interviews with anonymous polls",
            ],
            correctIndex: 1,
            evidenceQuote:
              "Hochwertiger Journalismus zeichnet sich hingegen dadurch aus, Unsicherheiten offen zu benennen, Stichprobengrößen einzuordnen und konkurrierende Deutungen fair nebeneinanderzustellen.",
            explanation:
              "Quality reporting makes methodological limits and scientific debate transparent.",
          },
          {
            id: "c1-capstone-rd-e3",
            prompt: "What drawback of nuanced journalism does the author acknowledge?",
            options: [
              "It violates press privacy statutes.",
              "It prevents experts from revising hypotheses.",
              "It demands greater reader patience than sensational headlines.",
              "It cannot be published digitally.",
            ],
            correctIndex: 2,
            evidenceQuote:
              "Zwar fordern differenzierte Berichte vom Leser mehr Geduld als zugespitzte Schlagzeilen",
            explanation:
              "Nuanced contextualization requires more reader engagement than punchy clicks.",
          },
          {
            id: "c1-capstone-rd-e4",
            prompt: "Why does the author still insist on transparency about uncertainty?",
            options: [
              "Because print newspapers depend on longer articles",
              "Because politicians forbid short headlines",
              "Because algorithms reward technical footnotes",
              "Because transparency is the sole durable basis for public trust in evidence-based debate",
            ],
            correctIndex: 3,
            evidenceQuote:
              "doch dürfte genau diese Transparenz langfristig die einzige verlässliche Grundlage sein, um gesellschaftliches Vertrauen in evidenzbasierte Debatten zu bewahren.",
            explanation:
              "Honesty about limits protects institutional credibility over the long run.",
          },
        ],
      },
      intermediate: {
        tier: "intermediate",
        formatLabel: "Goethe C1 Prüfungssimulation · Lesen Teil 2",
        title: "Technologischer Fortschritt, Klimaziele und soziale Gerechtigkeit im Dreieck der Transformation",
        passage:
          "Kaum ein politisches Projekt lässt sich heute isoliert betrachten: Dekarbonisierung, algorithmische Automatisierung und internationale Rohstoffkonkurrenz greifen unmittelbar ineinander. Werden etwa veraltete Industrieanlagen durch hochautomatisierte, klimaneutrale Fertigungsstraßen ersetzt, sinken zwar die Emissionen spürbar, doch verschieben sich gleichzeitig Qualifikationsanforderungen und regionale Beschäftigungschancen. Ohne gezielte Weiterbildungsprogramme und soziale Ausgleichsmechanismen wächst in betroffenen Industrieregionen die Sorge vor sozialem Abstieg – ein Nährboden, auf dem demokratische Reformbereitschaft schwindet. Ökonomen warnen deshalb vor einer rein technokratischen Sichtweise, die Transformation allein über CO2-Preise oder Effizienzkennzahlen steuern möchte. Ebenso wenig überzeugen jedoch strukturkonservative Bremsmanöver, die überholte Geschäftsmodelle dauerhaft subventionieren und den unvermeidlichen Strukturwandel bloß verteuern. Tragfähige Zukunftspolitik verlangt eine bewusste Synthese: Sie koppelt verlässliche ökologische Leitplanken mit frühzeitiger Qualifizierung der Belegschaften und transparenter Beteiligung vor Ort, sodass wirtschaftliche Erneuerung nicht als Verlust, sondern als gemeinsame Perspektive erlebt wird.",
        questions: [
          {
            id: "c1-capstone-rd-i1",
            prompt: "What double effect can replacing old factories with automated green plants produce?",
            options: [
              "Emissions fall noticeably while skill demands and regional employment prospects shift.",
              "Emissions double while wages increase uniformly.",
              "Raw-material competition disappears altogether.",
              "Workers avoid needing any further vocational training.",
            ],
            correctIndex: 0,
            evidenceQuote:
              "sinken zwar die Emissionen spürbar, doch verschieben sich gleichzeitig Qualifikationsanforderungen und regionale Beschäftigungschancen.",
            explanation:
              "Decarbonization and automation intersect with social and regional labor disruptions.",
          },
          {
            id: "c1-capstone-rd-i2",
            prompt: "What political consequence threatens if transition omits training and social compensation?",
            options: [
              "Export companies voluntarily relocate overseas.",
              "Fear of downward mobility erodes public readiness for democratic reform.",
              "Central banks lower interest rates permanently.",
              "Carbon prices lose legal validity in courts.",
            ],
            correctIndex: 1,
            evidenceQuote:
              "wächst in betroffenen Industrieregionen die Sorge vor sozialem Abstieg – ein Nährboden, auf dem demokratische Reformbereitschaft schwindet.",
            explanation:
              "Perceived social insecurity weakens support for structural climate reforms.",
          },
          {
            id: "c1-capstone-rd-i3",
            prompt: "Why does the passage reject purely defensive subsidies for outdated business models?",
            options: [
              "They eliminate all regional jobs overnight.",
              "They encourage excessive automation in care professions.",
              "They merely make inevitable structural change more expensive without halting it.",
              "They violate municipal zoning plans.",
            ],
            correctIndex: 2,
            evidenceQuote:
              "die überholte Geschäftsmodelle dauerhaft subventionieren und den unvermeidlichen Strukturwandel bloß verteuern.",
            explanation:
              "Propping up obsolete structures delays adaptation at high fiscal cost.",
          },
          {
            id: "c1-capstone-rd-i4",
            prompt: "What synthesis characterizes sustainable transition policy according to the conclusion?",
            options: [
              "Steering exclusively via carbon prices and efficiency metrics",
              "Freezing industrial change until international consensus is unanimous",
              "Replacing local participation with federal decrees",
              "Pairing reliable ecological guardrails with proactive workforce upskilling and local participation",
            ],
            correctIndex: 3,
            evidenceQuote:
              "Sie koppelt verlässliche ökologische Leitplanken mit frühzeitiger Qualifizierung der Belegschaften und transparenter Beteiligung vor Ort",
            explanation:
              "Combining ecological clarity, worker training, and civic voice makes renewal socially legitimate.",
          },
        ],
      },
      hard: {
        tier: "hard",
        formatLabel: "Goethe C1 Prüfungssimulation · Lesen Teil 3",
        title: "Demokratische Handlungsfähigkeit im Jahrhundert überlappender Krisen",
        passage:
          "Politikwissenschaftler beobachten gegenwärtig eine paradoxe Gleichzeitigkeit: Während globale Herausforderungen wie Klimawandel, KI-Regulierung und geopolitische Lieferrisiken rasche, länderübergreifende Entscheidungen verlangen, wirken demokratische Verfahren vielerorts erschöpft und polarisiert. Aus dieser Diagnose ziehen manche Theoretiker den vorschnellen Schluss, parlamentarische Kompromisssuche sei der Komplexität des einundzwanzigsten Jahrhunderts nicht mehr gewachsen; effiziente Expertenstäbe oder automatisierte Steuerungssysteme müssten langwierige Debatten ablösen. Ein solcher Technokratismus verkennt allerdings, woraus politische Entscheidungen überhaupt ihre Stabilität beziehen. Werden tiefgreifende Einschnitte ohne öffentliche Rechtfertigung und ohne Einspruchsrechte unabhängiger Gerichte verordnet, mag ein Beschluss zwar schneller auf dem Papier stehen, stößt bei der Umsetzung jedoch auf erbitterten Widerstand und verliert jede Bindungskraft. Umgekehrt darf demokratische Beteiligung nicht in endlose Vetospiralen münden, die überfällige Infrastrukturprojekte jahrelang blockieren. Erfolgreiche Reformstaaten verbinden daher gestraffte, digital transparente Verwaltungsverfahren mit echten bürgerschaftlichen Konsultationen und unantastbarem Grundrechtsschutz – denn Legitimität und Effizienz bilden letztlich keinen Gegensatz, sondern bedingen einander.",
        questions: [
          {
            id: "c1-capstone-rd-h1",
            prompt: "What paradox do political scientists currently observe?",
            options: [
              "Overlapping global crises demand swift cross-border decisions while democratic processes often appear exhausted and polarized.",
              "Citizens reject rapid solutions whenever economic growth is high.",
              "Experts refuse to advise parliamentary committees on AI.",
              "Constitutional courts have banned cross-border trade agreements.",
            ],
            correctIndex: 0,
            evidenceQuote:
              "Während globale Herausforderungen wie Klimawandel, KI-Regulierung und geopolitische Lieferrisiken rasche, länderübergreifende Entscheidungen verlangen, wirken demokratische Verfahren vielerorts erschöpft und polarisiert.",
            explanation:
              "There is a mismatch between urgent systemic challenges and strained deliberative capacity.",
          },
          {
            id: "c1-capstone-rd-h2",
            prompt: "Why does the author reject replacing parliamentary debate with technocratic expert rule?",
            options: [
              "Experts are always slower than local municipalities.",
              "Imposing drastic policies without public justification and judicial recourse breeds fierce resistance and weakens compliance.",
              "Automated software cannot calculate economic budgets.",
              "Technocratic committees cost more than nationwide referenda.",
            ],
            correctIndex: 1,
            evidenceQuote:
              "Werden tiefgreifende Einschnitte ohne öffentliche Rechtfertigung und ohne Einspruchsrechte unabhängiger Gerichte verordnet, mag ein Beschluss zwar schneller auf dem Papier stehen, stößt bei der Umsetzung jedoch auf erbitterten Widerstand und verliert jede Bindungskraft.",
            explanation:
              "Speed on paper fails in practice without democratic legitimacy and legal recourse.",
          },
          {
            id: "c1-capstone-rd-h3",
            prompt: "What opposite extreme does the author criticize regarding participation?",
            options: [
              "Holding municipal elections every four years",
              "Publishing draft laws in plain language",
              "Endless veto loops that stall overdue infrastructure projects for years",
              "Empowering independent constitutional courts",
            ],
            correctIndex: 2,
            evidenceQuote:
              "Umgekehrt darf demokratische Beteiligung nicht in endlose Vetospiralen münden, die überfällige Infrastrukturprojekte jahrelang blockieren.",
            explanation:
              "Dysfunctional procedural gridlock undermines democratic effectiveness as well.",
          },
          {
            id: "c1-capstone-rd-h4",
            prompt: "What relationship between legitimacy and efficiency concludes the essay?",
            options: [
              "Efficiency must permanently override fundamental rights.",
              "Legitimacy exists only in small non-industrial states.",
              "Public consultations replace administrative law.",
              "Legitimacy and efficiency are mutually dependent rather than opposites.",
            ],
            correctIndex: 3,
            evidenceQuote:
              "denn Legitimität und Effizienz bilden letztlich keinen Gegensatz, sondern bedingen einander.",
            explanation:
              "Streamlined transparent execution, citizen input, and rule-of-law safeguards reinforce each other.",
          },
        ],
      },
    },
    listening: {
      easy: {
        tier: "easy",
        formatLabel: "Goethe C1 Prüfungssimulation · Hören Teil 1",
        title: "Forschungstransfer zwischen Universität und Gesellschaft",
        contextEn:
          "Moderator Laura Engel speaks with university rector Prof. Dr. Bastian Frey about making academic research accessible without oversimplifying.",
        maxReplays: 2,
        dialogue: [
          {
            speaker: "Laura Engel",
            gender: "female",
            lineDe:
              "Herr Professor Frey, viele Hochschulen richten eigene Transferzentren ein. Erwartet die Politik inzwischen, dass jede Grundlagenforschung sofort wirtschaftlich verwertbar ist?",
            lineEn:
              "Professor Frey, many universities are setting up their own transfer centers. Do politicians now expect every piece of basic research to be immediately commercially exploitable?",
          },
          {
            speaker: "Prof. Dr. Bastian Frey",
            gender: "male",
            lineDe:
              "Diese Erwartung wäre fatal, Frau Engel. Grundlagenforschung verfolgt offene Fragen ohne garantierten Markterfolg – gerade daraus entstehen langfristig die größten Durchbrüche.",
            lineEn:
              "That expectation would be fatal, Ms. Engel. Basic research pursues open questions without guaranteed market success—precisely from that emerge the greatest breakthroughs in the long run.",
          },
          {
            speaker: "Laura Engel",
            gender: "female",
            lineDe:
              "Worin liegt dann der Sinn solcher Transferzentren für die breite Öffentlichkeit?",
            lineEn:
              "Where, then, lies the purpose of such transfer centers for the broader public?",
          },
          {
            speaker: "Prof. Dr. Bastian Frey",
            gender: "male",
            lineDe:
              "Sie bauen Brücken: Einerseits helfen sie Ausgründungen beim Schutz von Patenten, andererseits erklären Wissenschaftlerinnen in Bürgerforen verständlich, welche Grenzen ihre Studien haben.",
            lineEn:
              "They build bridges: on one hand they help spin-offs protect patents, on the other hand scientists explain intelligibly in citizen forums what limits their studies have.",
          },
          {
            speaker: "Laura Engel",
            gender: "female",
            lineDe:
              "Guter Transfer bedeutet also nicht PR-Glanz, sondern ehrlichen Dialog über Chancen und Unsicherheiten.",
            lineEn:
              "Good transfer therefore does not mean PR gloss, but an honest dialogue about opportunities and uncertainties.",
          },
        ],
        questions: [
          {
            id: "c1-capstone-ls-e1",
            prompt: "Why does Prof. Frey warn against demanding immediate market applicability from basic research?",
            options: [
              "Pursuing open questions without guaranteed profit produces the biggest long-term breakthroughs.",
              "Universities lack legal departments to sign contracts.",
              "Companies dislike collaborating with public universities.",
              "Basic research requires no public funding.",
            ],
            correctIndex: 0,
            evidenceQuote:
              "Grundlagenforschung verfolgt offene Fragen ohne garantierten Markterfolg – gerade daraus entstehen langfristig die größten Durchbrüche.",
            explanation:
              "Short-term commercial pressure would stifle foundational discoveries.",
          },
          {
            id: "c1-capstone-ls-e2",
            prompt: "What dual role do transfer centers serve according to Prof. Frey?",
            options: [
              "Replacing academic journals and grading student exams",
              "Supporting spin-off patent protection and communicating study limits in public forums",
              "Banning corporate research funding on campus",
              "Setting national energy prices directly",
            ],
            correctIndex: 1,
            evidenceQuote:
              "Einerseits helfen sie Ausgründungen beim Schutz von Patenten, andererseits erklären Wissenschaftlerinnen in Bürgerforen verständlich, welche Grenzen ihre Studien haben.",
            explanation:
              "Transfer encompasses both entrepreneurial spin-off support and honest civic dialogue.",
          },
          {
            id: "c1-capstone-ls-e3",
            prompt: "What should scientists explicitly share in citizen forums?",
            options: [
              "Confidential university salary scales",
              "Sensationalized headlines",
              "The methodological limits of their studies",
              "Stock-market tips for graduates",
            ],
            correctIndex: 2,
            evidenceQuote:
              "welche Grenzen ihre Studien haben.",
            explanation:
              "Communicating study boundaries fosters realistic public understanding.",
          },
          {
            id: "c1-capstone-ls-e4",
            prompt: "How does Laura Engel summarize effective knowledge transfer?",
            options: [
              "Polished public-relations campaigns",
              "Mandatory patent licensing for every lecture",
              "Restricting research topics to engineering",
              "Honest dialogue about opportunities and uncertainties rather than PR gloss",
            ],
            correctIndex: 3,
            evidenceQuote:
              "Guter Transfer bedeutet also nicht PR-Glanz, sondern ehrlichen Dialog über Chancen und Unsicherheiten.",
            explanation:
              "Credible transfer prioritizes candor over marketing polish.",
          },
        ],
      },
      intermediate: {
        tier: "intermediate",
        formatLabel: "Goethe C1 Prüfungssimulation · Hören Teil 2",
        title: "Soziale Akzeptanz in der wirtschaftlichen Transformation",
        contextEn:
          "Moderator Eva Kunz debates socially balanced green transition policies with sociologist Dr. Hannah Schäfer and economist Dr. Moritz Lange.",
        maxReplays: 2,
        dialogue: [
          {
            speaker: "Eva Kunz",
            gender: "female",
            lineDe:
              "Herr Dr. Lange, viele Ökonomen bezeichnen einen einheitlichen CO2-Preis als effizientestes Instrument für Klimaneutralität. Warum stößt er in der Bevölkerung oft auf Widerstand?",
            lineEn:
              "Dr. Lange, many economists call a uniform carbon price the most efficient instrument for climate neutrality. Why does it often encounter resistance among the population?",
          },
          {
            speaker: "Dr. Moritz Lange",
            gender: "male",
            lineDe:
              "Weil Lenkungspreise ohne Ausgleich einkommensschwache Haushalte prozentual weit härter treffen als wohlhabende – etwa beim Heizen oder Pendeln auf dem Land.",
            lineEn:
              "Because steering prices without compensation hit low-income households far harder in percentage terms than wealthy ones—for instance with heating or rural commuting.",
          },
          {
            speaker: "Dr. Hannah Schäfer",
            gender: "female",
            lineDe:
              "Hinzu kommt das Gefühl mangelnder Alternativen: Verlangt man teurere Mobilität, bevor verlässliche Busverbindungen existieren, wirkt Klimapolitik wie bloße Bestrafung.",
            lineEn:
              "Added to that is the feeling of lacking alternatives: if one demands costlier mobility before reliable bus connections exist, climate policy feels like mere punishment.",
          },
          {
            speaker: "Eva Kunz",
            gender: "female",
            lineDe:
              "Wie ließe sich diese Spaltung zwischen ökologischer Dringlichkeit und sozialer Fairness denn praktisch überbrücken?",
            lineEn:
              "How could this rift between ecological urgency and social fairness be bridged in practice?",
          },
          {
            speaker: "Dr. Moritz Lange",
            gender: "male",
            lineDe:
              "Indem Einnahmen aus der Bepreisung direkt als Klimageld pro Kopf zurückfließen – wer sparsam lebt, profitiert dann finanziell sogar spürbar.",
            lineEn:
              "By returning pricing revenues directly as a per-capita climate dividend—whoever lives frugally then even benefits noticeably financially.",
          },
          {
            speaker: "Dr. Hannah Schäfer",
            gender: "female",
            lineDe:
              "Und indem gleichzeitig gezielt in öffentlichen Nahverkehr und berufliche Weiterbildung investiert wird, damit niemand mit veralteten Strukturen alleingelassen wird.",
            lineEn:
              "And by simultaneously investing specifically in public transit and vocational upskilling so nobody is left alone with outdated structures.",
          },
        ],
        questions: [
          {
            id: "c1-capstone-ls-i1",
            prompt: "Why do uncompensated carbon prices trigger public backlash according to Dr. Lange?",
            options: [
              "They take a much higher share of low-income households' budgets for essentials like heating and commuting.",
              "Wealthy households are legally exempt from carbon pricing.",
              "Economists disagree on whether carbon prices reduce emissions.",
              "Energy companies refuse to print invoices clearly.",
            ],
            correctIndex: 0,
            evidenceQuote:
              "Weil Lenkungspreise ohne Ausgleich einkommensschwache Haushalte prozentual weit härter treffen als wohlhabende – etwa beim Heizen oder Pendeln auf dem Land.",
            explanation:
              "Regressive percentage impact hits lower-income commuters and renters hardest.",
          },
          {
            id: "c1-capstone-ls-i2",
            prompt: "What psychological/practical factor does Dr. Schäfer add?",
            options: [
              "Citizens want higher fuel taxes in cities.",
              "Raising driving costs before reliable buses exist makes policy feel punitive.",
              "Rural residents never use public transit when available.",
              "Vocational schools refuse to teach green skills.",
            ],
            correctIndex: 1,
            evidenceQuote:
              "Verlangt man teurere Mobilität, bevor verlässliche Busverbindungen existieren, wirkt Klimapolitik wie bloße Bestrafung.",
            explanation:
              "Without practical alternatives, price signals feel coercive rather than empowering.",
          },
          {
            id: "c1-capstone-ls-i3",
            prompt: "How does Dr. Lange propose making carbon pricing socially fair?",
            options: [
              "By exempting industrial exporters permanently",
              "By freezing energy prices across all sectors",
              "By rebating carbon revenues directly as an equal per-capita climate dividend",
              "By abolishing taxes on diesel fuel",
            ],
            correctIndex: 2,
            evidenceQuote:
              "Indem Einnahmen aus der Bepreisung direkt als Klimageld pro Kopf zurückfließen – wer sparsam lebt, profitiert dann finanziell sogar spürbar.",
            explanation:
              "A per-capita rebate turns carbon pricing progressive for lower-emission households.",
          },
          {
            id: "c1-capstone-ls-i4",
            prompt: "What complementary investments does Dr. Schäfer call essential?",
            options: [
              "Expanding urban parking garages",
              "Subsidizing fossil-fuel heating indefinitely",
              "Shortening school semesters",
              "Investing in public transit and workforce upskilling",
            ],
            correctIndex: 3,
            evidenceQuote:
              "indem gleichzeitig gezielt in öffentlichen Nahverkehr und berufliche Weiterbildung investiert wird",
            explanation:
              "Infrastructure alternatives and retraining prevent workers and rural regions from being stranded.",
          },
        ],
      },
      hard: {
        tier: "hard",
        formatLabel: "Goethe C1 Prüfungssimulation · Hören Teil 3",
        title: "Überforderte Institutionen oder anpassungsfähige Demokratien?",
        contextEn:
          "Constitutional scholar Prof. Dr. Sibylle Kramer engages in a critical Q&A with doctoral candidate Lukas Reuter after a keynote lecture.",
        maxReplays: 2,
        dialogue: [
          {
            speaker: "Prof. Dr. Sibylle Kramer",
            gender: "female",
            lineDe:
              "Meine These lautet: Nicht die Langsamkeit demokratischer Beratung gefährdet unsere Zukunft, sondern die Illusion, man könne politische Konflikte durch technokratische Dekrete umgehen.",
            lineEn:
              "My thesis is this: it is not the slowness of democratic deliberation that endangers our future, but the illusion that one can bypass political conflicts through technocratic decrees.",
          },
          {
            speaker: "Lukas Reuter",
            gender: "male",
            lineDe:
              "Frau Professorin, halten Sie nicht umgekehrt ein gewisses Maß an beschleunigter Entscheidungsmacht für geboten, wenn Genehmigungen für Stromtrassen heute fast ein Jahrzehnt verschlingen?",
            lineEn:
              "Professor, do you not conversely consider a certain degree of accelerated decision-making authority necessary when permits for power lines today consume nearly a decade?",
          },
          {
            speaker: "Prof. Dr. Sibylle Kramer",
            gender: "female",
            lineDe:
              "Unbedingt – zwischen demokratischer Legitimation und bürokratischer Schwerfälligkeit verläuft ein scharfer Trennstrich. Überlange Aktenläufe entstehen oft nicht durch zu viel Demokratie, sondern durch veraltete Behördenprozesse.",
            lineEn:
              "Absolutely—a sharp dividing line runs between democratic legitimacy and bureaucratic sluggishness. Overlong administrative timelines often arise not from too much democracy, but from outdated agency processes.",
          },
          {
            speaker: "Lukas Reuter",
            gender: "male",
            lineDe:
              "Wie sieht dann eine Reform aus, die gleichzeitig zügiges Bauen ermöglicht und dennoch faire Einspruchsrechte schützt?",
            lineEn:
              "What, then, does a reform look like that simultaneously enables rapid construction while still protecting fair appeal rights?",
          },
          {
            speaker: "Prof. Dr. Sibylle Kramer",
            gender: "female",
            lineDe:
              "Erstens durch frühzeitige digitale Bürgerbeteiligung vor dem eigentlichen Baurecht, zweitens durch spezialisierte Gerichtssenate mit straffen Fristen – sodass Rechtsschutz rasch geklärt wird, statt Vorhaben endlos aufzuschieben.",
            lineEn:
              "First through early digital citizen participation prior to formal building approval, and second through specialized judicial chambers with tight deadlines—so legal protection is clarified quickly instead of delaying projects endlessly.",
          },
        ],
        questions: [
          {
            id: "c1-capstone-ls-h1",
            prompt: "What core thesis does Prof. Kramer present in her opening statement?",
            options: [
              "Trying to bypass political conflict via technocratic decrees threatens the future more than democratic deliberation.",
              "Democratic debate is too slow for modern industrial policy.",
              "Experts should replace parliaments in energy licensing.",
              "Public participation always stops infrastructure investment.",
            ],
            correctIndex: 0,
            evidenceQuote:
              "Nicht die Langsamkeit demokratischer Beratung gefährdet unsere Zukunft, sondern die Illusion, man könne politische Konflikte durch technokratische Dekrete umgehen.",
            explanation:
              "Bypassing democratic justification undermines durable public acceptance.",
          },
          {
            id: "c1-capstone-ls-h2",
            prompt: "Which concrete bottleneck does Lukas Reuter raise as a counter-challenge?",
            options: [
              "Excessive court fines on grid operators",
              "Ten-year permitting delays for essential power transmission lines",
              "Low voter turnout in municipal referenda",
              "Lack of engineering graduates",
            ],
            correctIndex: 1,
            evidenceQuote:
              "wenn Genehmigungen für Stromtrassen heute fast ein Jahrzehnt verschlingen?",
            explanation:
              "He points to severe licensing delays stalling green infrastructure.",
          },
          {
            id: "c1-capstone-ls-h3",
            prompt: "How does Prof. Kramer diagnose the root cause of multi-year licensing delays?",
            options: [
              "Too many citizens attend town-hall meetings.",
              "Constitutional rights forbid infrastructure upgrades.",
              "Outdated administrative workflows rather than excessive democracy cause most delays.",
              "Energy companies purposely delay their own lines.",
            ],
            correctIndex: 2,
            evidenceQuote:
              "Überlange Aktenläufe entstehen oft nicht durch zu viel Demokratie, sondern durch veraltete Behördenprozesse.",
            explanation:
              "She separates bureaucratic inefficiency from democratic participation.",
          },
          {
            id: "c1-capstone-ls-h4",
            prompt: "Which two-part reform does Prof. Kramer recommend?",
            options: [
              "Abolishing public hearings and banning environmental lawsuits",
              "Transferring court jurisdiction to private arbitration panels",
              "Extending permit windows to fifteen years",
              "Early digital citizen participation paired with specialized court chambers under strict deadlines",
            ],
            correctIndex: 3,
            evidenceQuote:
              "Erstens durch frühzeitige digitale Bürgerbeteiligung vor dem eigentlichen Baurecht, zweitens durch spezialisierte Gerichtssenate mit straffen Fristen",
            explanation:
              "Front-loaded dialogue and fast, specialized judicial review deliver both speed and rule-of-law fairness.",
          },
        ],
      },
    },
    writing: {
      easy: {
        tier: "easy",
        formatLabel: "Goethe C1 Prüfungssimulation · Schreiben (Quellensynthese)",
        scenarioEn:
          "Synthesize expert guidelines on transparent science communication without overstating preliminary studies.",
        promptDe:
          "Fassen Sie zusammen, weshalb reißerische Schlagzeilen über vorläufige Studien dem Vertrauen in Wissenschaft schaden, und erörtern Sie, wie Journalismus und Forschung redlich kommunizieren sollten.",
        requiredPoints: [
          {
            id: "c1-capstone-wr-e-p1",
            labelEn: "Explain harm of sensationalizing preliminary research",
            keywordsDe: ["schlagzeile", "vorläufig", "relativieren", "glaubwürdigkeit"],
          },
          {
            id: "c1-capstone-wr-e-p2",
            labelEn: "Highlight transparent reporting of limits & competing views",
            keywordsDe: ["unsicherheiten", "grenzen", "stichprobe", "perspektive"],
          },
          {
            id: "c1-capstone-wr-e-p3",
            labelEn: "Evaluate long-term payoff for public trust",
            keywordsDe: ["vertrauen", "dialog", "evidenz", "außer frage"],
          },
        ],
        minWords: 125,
        maxWords: 200,
        targetConnectors: ["einerseits", "hingegen", "zwar", "demzufolge"],
        modelAnswerDe:
          "In komplexen gesellschaftlichen Krisen dürfte die Qualität der Wissenschaftskommunikation für das öffentliche Vertrauen in Politik und Forschung außer Frage stehen. Einerseits stehen Redaktionen im digitalen Wettbewerb unter erheblichem Aufmerksamkeitsdruck, weshalb vorläufige Studienergebnisse häufig zu vermeintlichen wissenschaftlichen Durchbrüchen zugespitzt werden. Müssen solche voreilig gefeierten Befunde wenig später durch genauere Folgedaten relativiert werden, leidet jedoch die Glaubwürdigkeit empirischer Forschung insgesamt. Seriöser Journalismus hingegen ordnet Stichprobengrößen nüchtern ein, benennt methodische Grenzen offen und beleuchtet konkurrierende Deutungen konsequent aus mehr als einer Perspektive. Zwar verlangen derart differenzierte Berichte den Leserinnen mehr Geduld ab als knappe Schlagzeilen, doch stärkt genau diese intellektuelle Ehrlichkeit den sachlichen Dialog zwischen Wissenschaft und breiter Öffentlichkeit. Demzufolge sollten Hochschulen wie Medienhäuser verbleibende Unsicherheiten nicht kaschieren, sondern als normalen Bestandteil fortschreitender Evidenz transparent und verständlich erklären.",
      },
      intermediate: {
        tier: "intermediate",
        formatLabel: "Goethe C1 Prüfungssimulation · Schreiben (Diskursbeitrag)",
        scenarioEn:
          "Write a cohesive Goethe C1 discursive essay evaluating how ecological transformation can succeed without losing social cohesion.",
        promptDe:
          "Klimapolitische Maßnahmen wie ein steigender CO2-Preis werden oft als ökologisch notwendig, aber sozial ungerecht kritisiert. Erörtern Sie diesen Zielkonflikt und skizzieren Sie ein tragfähiges Gesamtkonzept.",
        requiredPoints: [
          {
            id: "c1-capstone-wr-i-p1",
            labelEn: "Analyze regressive burden on low-income & rural households",
            keywordsDe: ["co2-preis", "haushalte", "einkommensschwach", "pendel", "heizen"],
          },
          {
            id: "c1-capstone-wr-i-p2",
            labelEn: "Contrast technocratic pricing with social compensation & alternatives",
            keywordsDe: ["klimageld", "nahverkehr", "weiterbildung", "ausgleich"],
          },
          {
            id: "c1-capstone-wr-i-p3",
            labelEn: "Synthesize ecological goals with democratic legitimacy",
            keywordsDe: ["synthese", "legitimieren", "konsens", "akzeptanz"],
          },
        ],
        minWords: 150,
        maxWords: 235,
        targetConnectors: ["wenngleich", "andernfalls", "demgegenüber", "folglich"],
        modelAnswerDe:
          "Der Umbau zu einer klimaneutralen Wirtschaft berührt unmittelbar grundlegende Fragen sozialer Gerechtigkeit und demokratischer Akzeptanz. Wenngleich Ökonomen einen verlässlichen, schrittweise steigenden CO2-Preis zu Recht als wirksames und kosteneffizientes Lenkungsinstrument empfehlen, löst eine ungedämpfte Verteuerung von Heizen und täglicher Mobilität bei einkommensschwachen Haushalten sowie Pendlern auf dem Land berechtigte Sorgen vor spürbarem sozialem Abstieg aus. Steigen die Lebenshaltungskosten, bevor bezahlbarer öffentlicher Nahverkehr in der Fläche verfügbar ist, wirkt Umweltpolitik rasch wie bloße Bestrafung; andernfalls bricht ein breiter gesellschaftlicher Konsens innerhalb kurzer Zeit weg. Demgegenüber lässt sich das ökologische Postulat keinesfalls durch dauerhafte Subventionen veralteter Verbrennungstechniken umgehen, da dies den unvermeidlichen Strukturwandel bloß verteuert. Eine überzeugende politische Synthese koppelt Lenkungspreise deshalb zwingend an einen direkten sozialen Ausgleich über ein pro Kopf gezahltes Klimageld sowie an massive Investitionen in Schienenverkehr und berufliche Weiterbildung. Folglich lassen sich tiefgreifende Reformen nur dann dauerhaft legitimieren, wenn ökologische Dringlichkeit und soziale Verlässlichkeit konsequent Hand in Hand gehen.",
      },
      hard: {
        tier: "hard",
        formatLabel: "Goethe C1 Prüfungssimulation · Schreiben Teil 2 (Vollprüfung)",
        scenarioEn:
          "Author a full Goethe C1 exam synthesis integrating institutional speed, constitutional rule-of-law safeguards, and civic participation in crisis governance.",
        promptDe:
          "Angesichts überlappender Krisen fordern einige Stimmen stärkere Expertenvollmachten auf Kosten langwieriger parlamentarischer Verfahren, während andere vor technokratischer Entmündigung warnen. Entwickeln Sie aus beiden Positionen eine begründete Synthese für eine handlungsfähige Demokratie.",
        requiredPoints: [
          {
            id: "c1-capstone-wr-h-p1",
            labelEn: "Weigh urgency of crisis decisions against technocratic overreach",
            keywordsDe: ["technokrat", "krisen", "legitimieren", "widerstand", "rechtfertigung"],
          },
          {
            id: "c1-capstone-wr-h-p2",
            labelEn: "Distinguish bureaucratic inefficiency from democratic safeguards",
            keywordsDe: ["bürokrat", "genehmigung", "gewaltenteilung", "veto"],
          },
          {
            id: "c1-capstone-wr-h-p3",
            labelEn: "Articulate integrated C1 institutional reform synthesis",
            keywordsDe: ["synthese", "gerichte", "beteiligung", "postulat", "konsens"],
          },
        ],
        minWords: 175,
        maxWords: 260,
        targetConnectors: ["während", "nichtsdestoweniger", "hingegen", "demzufolge"],
        modelAnswerDe:
          "Die Frage, ob demokratische Institutionen mit der hohen Geschwindigkeit moderner Doppelkrisen noch Schritt halten können, steht gegenwärtig im Zentrum verfassungs- und staatspolitischer Debatten. Während Befürworter gestraffter Exekutivvollmachten eindringlich darauf verweisen, dass Klimawandel, Energiewende, KI-Aufsicht und geopolitische Lieferrisiken keinen jahrelangen Aufschub mehr duldeten, warnen Verfassungsrechtlerinnen zu Recht vor einer verhängnisvollen technokratischen Illusion. Würden tiefgreifende wirtschaftliche und soziale Einschnitte ohne öffentliche Rechtfertigung und parlamentarischen Konsens von oben verordnet, blieben Beschlüsse zwar auf dem Papier effizient, stießen bei der praktischen Umsetzung jedoch auf erbitterten gesellschaftlichen Widerstand und ließen sich demokratisch kaum dauerhaft legitimieren. Nichtsdestoweniger darf berechtigte Kritik an veralteten Behördenprozessen und endlosen Vetospiralen bei wichtigen Infrastrukturprojekten nicht leichtfertig abgetan werden. Das entscheidende Postulat liegt hingegen in einer sauberen Trennung zwischen bürokratischer Schwerfälligkeit und rechtsstaatlicher Kontrolle: Nicht parlamentarische Beratung oder unabhängige Gerichte bremsen überfällige Reformen aus, sondern analoge Aktenläufe, zersplitterte Zuständigkeiten und mangelnde politische Priorisierung. Demzufolge gelingt eine zukunftsfähige Synthese dort, wo digitale Verwaltungsverfahren, frühzeitige bürgerschaftliche Beteiligung und zügig entscheidende Fachgerichte mit verbindlichen Fristen zusammenwirken – damit demokratische Freiheit und staatliche Handlungsfähigkeit einander wechselseitig stärken.",
      },
    },
    speaking: {
      easy: {
        tier: "easy",
        formatLabel: "Goethe C1 Prüfungssimulation · Sprechen Teil 1",
        scenarioEn:
          "Deliver an exam-ready C1 short presentation evaluating how public trust in science can be strengthened.",
        promptDe:
          "Präsentieren Sie, warum transparente Wissenschaftskommunikation für eine informierte Öffentlichkeit unverzichtbar ist, und benennen Sie konkrete Qualitätskriterien.",
        cueCards: [
          "Erwartungen der Gesellschaft an schnelle Antworten einordnen",
          "Risiken zugespitzter Medienberichte aufzeigen",
          "Kriterien ehrlicher Forschungskommunikation formulieren",
        ],
        targetPhrases: [
          {
            labelEn: "Introduce the core tension",
            patternsDe: ["im spannungsfeld zwischen", "einerseits wünscht sich die öffentlichkeit", "angesichts komplexer krisen"],
          },
          {
            labelEn: "Critique premature hype",
            patternsDe: ["problematisch wird es jedoch", "großen schaden richtet an", "wenn vorläufige daten"],
          },
          {
            labelEn: "State communication standards",
            patternsDe: ["vertrauen entsteht vielmehr dadurch", "unverzichtbar erscheint deshalb", "entscheidend wäre ein offener umgang"],
          },
        ],
        minWords: 95,
        modelTranscriptDe:
          "Ich möchte heute darlegen, wie Forschung und Medien das Vertrauen der breiten Öffentlichkeit dauerhaft sichern können. Angesichts komplexer Krisen erwartet die Gesellschaft schnelle und möglichst eindeutige Antworten. Problematisch wird es jedoch, wenn vorläufige Daten vorschnell als endgültige Wahrheit verkauft und wenige Monate später wieder relativiert werden müssen. Zuerst verunsichert ein solcher Kurs viele Bürgerinnen und stärkt unnötige Skepsis gegenüber Experten. Vertrauen entsteht vielmehr dadurch, dass Fachleute offen über methodische Unsicherheiten sprechen und einzelne Studien nachvollziehbar einordnen. Außerdem sollten Journalisten meiner Meinung nach unterschiedliche Deutungen fair abwägen, und deshalb bleibt ehrliche Transparenz der beste Schutz gegen Desinformation und Übertreibung.",
        partnerQuestionDe:
          "Führt das offene Betonen wissenschaftlicher Unsicherheiten in Talkshows nicht manchmal dazu, dass Laien den Eindruck bekommen, Forschung wisse eigentlich nichts sicher?",
      },
      intermediate: {
        tier: "intermediate",
        formatLabel: "Goethe C1 Prüfungssimulation · Sprechen Teil 2",
        scenarioEn:
          "Conduct a structured C1 debate contribution balancing climate urgency with social fairness and democratic consent.",
        promptDe:
          "Diskutieren Sie, unter welchen Bedingungen ökologische Transformation sowohl wirtschaftlich wirksam als auch sozial gerecht gelingen kann.",
        cueCards: [
          "Soziale Belastung ungedämpfter Lenkungspreise benennen",
          "Rolle von Ausgleichszahlungen und Infrastruktur erläutern",
          "Bedeutung von Qualifizierung für Akzeptanz hervorheben",
        ],
        targetPhrases: [
          {
            labelEn: "Evaluate economic instrument",
            patternsDe: ["aus ökonomischer sicht überzeugt", "zwar steuert ein einheitlicher preis", "grundsätzlich setzt ein preis"],
          },
          {
            labelEn: "Raise social objection",
            patternsDe: ["gleichwohl trifft eine solche abgabe", "ohne sozialen ausgleich hingegen", "kritisch ins gewicht fällt dabei"],
          },
          {
            labelEn: "Present integrated solution",
            patternsDe: ["tragfähig wird die transformation erst", "deshalb braucht es ein gesamtpaket", "entscheidend für demokratische akzeptanz"],
          },
        ],
        minWords: 110,
        modelTranscriptDe:
          "In der Debatte um eine gerechte Klimatransformation möchte ich zwei zentrale Perspektiven zusammenführen. Aus ökonomischer Sicht überzeugt ein einheitlicher CO2-Preis, weil er Investitionen effizient lenkt und verlässliche Anreize für saubere Technologien schafft. Ohne sozialen Ausgleich hingegen trifft eine solche Verteuerung einkommensschwache Haushalte sowie ländliche Pendler überproportional hart, weshalb rasch spürbarer Unmut entsteht. Zuerst sollten die staatlichen Einnahmen deshalb als direktes Klimageld pro Kopf an alle Bürgerinnen zurückfließen, und außerdem muss der Staat gezielt in den öffentlichen Nahverkehr investieren. Tragfähig wird die Transformation erst, wenn Beschäftigte gleichzeitig faire Weiterbildungschancen erhalten und Veränderungen aktiv vor Ort mitgestalten dürfen. Meiner Meinung nach sichern erst finanzielle Verlässlichkeit und soziale Balance den nötigen demokratischen Konsens.",
        partnerQuestionDe:
          "Wie verhindert man, dass ein pro Kopf ausgezahltes Klimageld am Ende schlicht für zusätzlichen Konsum statt für klimafreundliche Investitionen genutzt wird?",
      },
      hard: {
        tier: "hard",
        formatLabel: "Goethe C1 Prüfungssimulation · Abschließende Verteidigung",
        scenarioEn:
          "Defend an overarching Goethe C1 thesis integrating rapid crisis governance, judicial independence, and public deliberation.",
        promptDe:
          "Verteidigen Sie im Prüfungsgespräch die These, dass sich demokratische Kontrolle und schnelle Handlungsfähigkeit in Krisenzeiten nicht widersprechen, sondern gegenseitig bedingen.",
        cueCards: [
          "Technokratische Kurzschlüsse begründet zurückweisen",
          "Unterschied zwischen Rechtsstaat und Bürokratie herausarbeiten",
          "Konkrete Reformvorschläge für moderne Demokratien verteidigen",
        ],
        targetPhrases: [
          {
            labelEn: "Challenge technocratic premise",
            patternsDe: ["hinter dem ruf nach expertenherrschaft steckt", "die vorstellung, autoritäre abkürzungen", "bei näherer prüfung erweist sich diese annahme"],
          },
          {
            labelEn: "Separate rule of law from red tape",
            patternsDe: ["entscheidend ist die präzise trennung zwischen", "man darf rechtsstaatliche kontrolle nicht mit", "vielmehr liegt die bremse meist"],
          },
          {
            labelEn: "Synthesize democratic resilience",
            patternsDe: ["daraus folgt für eine zukunftsfähige demokratie", "im ergebnis bedingen sich", "nur durch diese verbindung"],
          },
        ],
        minWords: 120,
        modelTranscriptDe:
          "Ich vertrete die Überzeugung, dass Demokratie und Handlungsfähigkeit kein Gegensatz sind. Bei näherer Prüfung erweist sich diese Annahme, wonach schnelle Dekrete ohne Parlament effizienter seien, als kurzgedacht, weil tiefgreifende Maßnahmen ohne gesellschaftliche Rechtfertigung am Widerstand bei der praktischen Umsetzung im Alltag scheitern. Entscheidend ist die präzise Trennung zwischen demokratischer Legitimation und veralteter Bürokratie. Man darf rechtsstaatliche Kontrolle nicht mit endlosen Papierformularen verwechseln, denn meist verzögern schlicht analoge Aktenläufe und fehlende Prioritäten dringende Bauvorhaben. Zuerst sollten öffentliche Verwaltungen ihre Verfahren konsequent digitalisieren und Bürgerinnen frühzeitig einbinden, und außerdem könnten spezialisierte Gerichtssenate mit straffen gesetzlichen Fristen Einsprüche zügig prüfen. Im Ergebnis bedingen sich meiner Meinung nach Verlässlichkeit und Tempo wechselseitig, weshalb erst das Zusammenspiel aus Freiheit, Transparenz und klaren Verfahren Krisen dauerhaft bewältigt.",
        partnerQuestionDe:
          "Wo sehen Sie die äußerste Grenze für beschleunigte Verfahren, bevor der Grundrechtsschutz betroffener Anwohnerinnen faktisch ausgehöhlt wird?",
      },
    },
  },
];
