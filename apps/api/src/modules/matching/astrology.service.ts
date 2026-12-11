import { BadRequestException, Injectable } from '@nestjs/common';
import { Body, Ecliptic, GeoVector } from 'astronomy-engine';

type BirthProfile = { birthDate: string };
const zodiac = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
];
const elements = ['fire', 'earth', 'air', 'water'];
const modalities = ['cardinal', 'fixed', 'mutable'];
const bodies = [
  Body.Sun,
  Body.Moon,
  Body.Mercury,
  Body.Venus,
  Body.Mars,
  Body.Jupiter,
  Body.Saturn,
  Body.Uranus,
  Body.Neptune,
  Body.Pluto,
];
const archetypes = [
  'Magician',
  'High Priestess',
  'Empress',
  'Emperor',
  'Hierophant',
  'Lovers',
  'Chariot',
  'Justice',
  'Hermit',
  'Wheel of Fortune',
  'Strength',
  'Hanged Man',
  'Transformation',
  'Temperance',
  'Devil',
  'Tower',
  'Star',
  'Moon',
  'Sun',
  'Judgement',
  'World',
  'Fool',
];
const archetypeThemes = [
  'initiative',
  'intuition',
  'care',
  'structure',
  'tradition',
  'connection',
  'direction',
  'balance',
  'reflection',
  'change',
  'courage',
  'perspective',
  'renewal',
  'patience',
  'intensity',
  'rebuilding',
  'hope',
  'sensitivity',
  'warmth',
  'self-awareness',
  'completion',
  'curiosity',
];
const planetThemes: Record<string, string> = {
  Sun: 'identity and direction',
  Moon: 'emotional needs',
  Mercury: 'communication',
  Venus: 'affection and values',
  Mars: 'drive and attraction',
  Jupiter: 'growth and optimism',
  Saturn: 'commitment and boundaries',
  Uranus: 'independence and change',
  Neptune: 'imagination and expectations',
  Pluto: 'intensity and transformation',
};
const aspectRules = [
  { name: 'conjunction', angle: 0, score: 85 },
  { name: 'sextile', angle: 60, score: 82 },
  { name: 'square', angle: 90, score: 40 },
  { name: 'trine', angle: 120, score: 95 },
  { name: 'opposition', angle: 180, score: 55 },
];
const precision =
  'Birth-date sky snapshot at 12:00 UTC. Local birth time and city are not applied; the Moon and cusp signs may differ at the actual birth time. Ascendant and houses require a verified timezone and coordinates.';

export function angularDistance(a: number, b: number) {
  return Math.abs(((((a - b + 540) % 360) + 360) % 360) - 180);
}

function digitSum(value: number) {
  return String(value)
    .split('')
    .reduce((sum, digit) => sum + Number(digit), 0);
}
function reduceTo(value: number, maximum: number): number {
  return value > maximum ? reduceTo(digitSum(value), maximum) : value;
}
function mean(values: number[]) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

@Injectable()
export class AstrologyService {
  blueprint(profile: BirthProfile) {
    const date = new Date(`${profile.birthDate}T12:00:00Z`);
    if (
      !Number.isFinite(date.valueOf()) ||
      date.toISOString().slice(0, 10) !== profile.birthDate
    ) {
      throw new BadRequestException(
        'A valid birth date is required for your sky profile',
      );
    }
    const placements = bodies.map((body) => {
      const longitude = Ecliptic(GeoVector(body, date, true)).elon;
      const signIndex = Math.floor(longitude / 30) % 12;
      return {
        body,
        longitude: Number(longitude.toFixed(2)),
        sign: zodiac[signIndex],
        degree: Number((longitude % 30).toFixed(1)),
        element: elements[signIndex % 4],
        modality: modalities[signIndex % 3],
      };
    });
    const [year, month, day] = profile.birthDate.split('-').map(Number) as [
      number,
      number,
      number,
    ];
    const dayNode = reduceTo(day, 22);
    const yearNode = reduceTo(digitSum(year), 22);
    const foundation = reduceTo(dayNode + month + yearNode, 22);
    const core = reduceTo(dayNode + month + yearNode + foundation, 22);
    const values = [
      month,
      reduceTo(month + yearNode, 22),
      yearNode,
      reduceTo(yearNode + foundation, 22),
      foundation,
      reduceTo(foundation + dayNode, 22),
      dayNode,
      reduceTo(dayNode + month, 22),
    ];
    return {
      version: 'astrodate-v2',
      precision,
      sun: placements[0].sign,
      moon: placements[1].sign,
      placements,
      elementBalance: elements.map((element) => ({
        element,
        count: placements.filter((placement) => placement.element === element)
          .length,
      })),
      matrix: {
        system: 'AstroDate 22-archetype date numerology',
        core,
        archetype: archetypes[core - 1],
        theme: archetypeThemes[core - 1],
        lifePath: reduceTo(digitSum(year) + digitSum(month) + digitSum(day), 9),
        nodes: values.map((value, index) => ({
          position: [
            'Inspiration',
            'Vision',
            'Roots',
            'Grounding',
            'Foundation',
            'Expression',
            'Identity',
            'Intuition',
          ][index],
          value,
          archetype: archetypes[value - 1],
        })),
        method:
          'Day, month, year-digit sum, and their sums are reduced by digit addition to 1–22; the center combines the four main nodes. Life path reduces all birth-date digits to 1–9. Symbolic numerology, not a natal chart or prediction.',
      },
    };
  }

  calculate(source: BirthProfile, target: BirthProfile) {
    return this.compare(this.blueprint(source), this.blueprint(target));
  }

  compare(
    source: ReturnType<AstrologyService['blueprint']>,
    target: ReturnType<AstrologyService['blueprint']>,
  ) {
    const aspects: {
      sourceBody: string;
      targetBody: string;
      aspect: string;
      orb: number;
      score: number;
    }[] = [];
    function pair(a: Body, b: Body) {
      const left = source.placements.find((placement) => placement.body === a)!;
      const right = target.placements.find(
        (placement) => placement.body === b,
      )!;
      const distance = angularDistance(left.longitude, right.longitude);
      const rule = aspectRules.reduce((best, candidate) =>
        Math.abs(distance - candidate.angle) < Math.abs(distance - best.angle)
          ? candidate
          : best,
      );
      const orb = Math.abs(distance - rule.angle);
      const limit =
        a === Body.Sun || a === Body.Moon || b === Body.Sun || b === Body.Moon
          ? 8
          : 6;
      if (orb > limit) return 60;
      const score = 60 + (rule.score - 60) * (1 - orb / limit);
      aspects.push({
        sourceBody: a,
        targetBody: b,
        aspect: rule.name,
        orb: Number(orb.toFixed(1)),
        score: Math.round(score),
      });
      return score;
    }
    const lifePathScore =
      source.matrix.lifePath === target.matrix.lifePath
        ? 85
        : source.matrix.lifePath % 2 === target.matrix.lifePath % 2
          ? 75
          : 63;
    const sharedNodes = source.matrix.nodes.filter(
      (node, index) => node.value === target.matrix.nodes[index]?.value,
    ).length;
    const sameCore = source.matrix.core === target.matrix.core;
    const matrixScore = mean([
      lifePathScore,
      sameCore ? 90 : 60,
      60 + (30 * sharedNodes) / source.matrix.nodes.length,
    ]);
    const dimensions = [
      {
        name: 'Emotional rhythm',
        weight: 25,
        score: mean([
          pair(Body.Moon, Body.Moon),
          pair(Body.Sun, Body.Moon),
          pair(Body.Moon, Body.Sun),
        ]),
        basis: 'Moon–Moon and both Sun–Moon connections',
      },
      {
        name: 'Communication',
        weight: 15,
        score: mean([
          pair(Body.Mercury, Body.Mercury),
          pair(Body.Mercury, Body.Moon),
          pair(Body.Moon, Body.Mercury),
        ]),
        basis: 'Mercury–Mercury and both Mercury–Moon connections',
      },
      {
        name: 'Attraction',
        weight: 20,
        score: mean([
          pair(Body.Venus, Body.Venus),
          pair(Body.Venus, Body.Mars),
          pair(Body.Mars, Body.Venus),
        ]),
        basis: 'Venus–Venus and both Venus–Mars connections',
      },
      {
        name: 'Stability',
        weight: 20,
        score: mean([
          pair(Body.Sun, Body.Sun),
          pair(Body.Saturn, Body.Sun),
          pair(Body.Sun, Body.Saturn),
          pair(Body.Jupiter, Body.Sun),
          pair(Body.Sun, Body.Jupiter),
        ]),
        basis: 'Sun, Saturn, and Jupiter connections',
      },
      {
        name: 'Growth',
        weight: 10,
        score: mean([
          pair(Body.Uranus, Body.Sun),
          pair(Body.Sun, Body.Uranus),
          pair(Body.Neptune, Body.Sun),
          pair(Body.Sun, Body.Neptune),
          pair(Body.Pluto, Body.Sun),
          pair(Body.Sun, Body.Pluto),
        ]),
        basis: 'Both Sun connections with Uranus, Neptune, and Pluto',
      },
      // ponytail: deliberately small symbolic layer; tune only against a published product scoring policy.
      {
        name: 'Date numerology',
        weight: 10,
        score: matrixScore,
        basis: `Equal thirds: life-path affinity (${source.matrix.lifePath} / ${target.matrix.lifePath}), central archetype overlap (${source.matrix.core} / ${target.matrix.core}), and ${sharedNodes} of 8 matching matrix nodes`,
      },
    ];
    const overallScore = Math.round(
      dimensions.reduce(
        (sum, dimension) => sum + (dimension.score * dimension.weight) / 100,
        0,
      ),
    );
    const ordered = [...aspects].sort((a, b) => a.orb - b.orb);
    const describe = (aspect: (typeof aspects)[number]) =>
      `Your ${aspect.sourceBody} ${aspect.aspect} their ${aspect.targetBody} · ${aspect.orb}° orb`;
    const supportive = ordered.filter(
      (aspect) =>
        ['trine', 'sextile', 'conjunction'].includes(aspect.aspect) &&
        aspect.score >= 65,
    );
    const tense = ordered.filter((aspect) =>
      ['square', 'opposition'].includes(aspect.aspect),
    );
    const strongestDimension = [...dimensions]
      .filter((dimension) => dimension.name !== 'Date numerology')
      .sort((a, b) => b.score - a.score)[0];
    const reasons = supportive.slice(0, 2).map((aspect) => ({
      title: `${aspect.sourceBody} × ${aspect.targetBody}`,
      explanation:
        aspect.aspect === 'conjunction'
          ? `This conjunction puts your ${planetThemes[aspect.sourceBody]} and their ${planetThemes[aspect.targetBody]} in close focus. In this reading, that can create a shared point of attention, with room needed for each person's differences.`
          : `This ${aspect.aspect} is read as ${aspect.aspect === 'trine' ? 'a natural flow' : 'an opportunity for cooperation'} between your ${planetThemes[aspect.sourceBody]} and their ${planetThemes[aspect.targetBody]}. It is one reason to explore how you connect in real life.`,
      evidence: describe(aspect),
    }));
    reasons.push({
      title: sameCore
        ? `A shared ${source.matrix.archetype} theme`
        : `${source.matrix.archetype} meets ${target.matrix.archetype}`,
      explanation: sameCore
        ? `Both matrices center on ${source.matrix.core}, ${source.matrix.archetype}, a symbolic theme of ${source.matrix.theme}. You may recognize this theme in one another; ask what it means to each of you.`
        : `Your center is ${source.matrix.core}, ${source.matrix.archetype} (${source.matrix.theme}); theirs is ${target.matrix.core}, ${target.matrix.archetype} (${target.matrix.theme}). These are different symbolic themes to explore rather than proof of compatibility.`,
      evidence: `Life paths ${source.matrix.lifePath} × ${target.matrix.lifePath} · ${sharedNodes} of 8 shared matrix positions`,
    });
    const title =
      overallScore >= 72 && supportive.length >= 2
        ? 'You could make a great couple'
        : overallScore >= 65
          ? 'A connection worth exploring'
          : overallScore >= 60
            ? 'Some common ground to explore'
            : 'Different rhythms to understand';
    const pairing = {
      title,
      summary:
        strongestDimension.score >= 65
          ? `Your strongest connection is ${strongestDimension.name.toLowerCase()}. ${sameCore ? `You share a theme of ${source.matrix.theme}.` : `Your matrix themes are ${source.matrix.theme} and ${target.matrix.theme}.`}`
          : 'Your charts suggest different rhythms. Start with a conversation.',
      reasons,
      watchFor: tense[0]
        ? `${describe(tense[0])}. In this reading, your ${planetThemes[tense[0].sourceBody]} and their ${planetThemes[tense[0].targetBody]} may need more explicit discussion. Ask about each other's needs rather than assuming.`
        : 'No close square or opposition appears among the compared placements. That does not rule out real-life differences; talk about expectations and boundaries.',
      matrix: {
        source: {
          core: source.matrix.core,
          archetype: source.matrix.archetype,
          theme: source.matrix.theme,
          lifePath: source.matrix.lifePath,
        },
        target: {
          core: target.matrix.core,
          archetype: target.matrix.archetype,
          theme: target.matrix.theme,
          lifePath: target.matrix.lifePath,
        },
        sharedNodes,
        score: Math.round(matrixScore),
      },
    };
    return {
      overallScore,
      pairing,
      sourceSun: source.sun,
      targetSun: target.sun,
      method:
        'AstroDate v2: planetary aspects 90%, date numerology 10%. A symbolic compatibility index, not a probability or a scientifically validated prediction.',
      dimensions: dimensions.map((dimension) => ({
        ...dimension,
        score: Math.round(dimension.score),
      })),
      aspects: ordered,
      strengths: ordered
        .filter((aspect) =>
          ['trine', 'sextile', 'conjunction'].includes(aspect.aspect),
        )
        .slice(0, 3)
        .map(describe),
      challenges: ordered
        .filter((aspect) => ['square', 'opposition'].includes(aspect.aspect))
        .slice(0, 3)
        .map(describe),
    };
  }
}
