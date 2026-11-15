import { describe, expect, it } from 'vitest';

import {
  buildExerciseImportPlan,
  buildReferenceSeedRows,
  hashExercise
} from '../src/import/catalogImportPlans.js';

describe('catalog import plans', () => {
  it('maps reference fixtures to database row names', () => {
    const plan = buildReferenceSeedRows({
      muscles: [
        {
          name: 'Chest',
          slug: 'chest',
          region: 'upper_body',
          muscleGroup: 'push',
          displayOrder: 10
        }
      ],
      equipment: [],
      categories: [],
      exerciseFlags: [],
      jointRegions: []
    });

    expect(plan.muscles).toEqual([
      {
        name: 'Chest',
        slug: 'chest',
        region: 'upper_body',
        muscle_group: 'push',
        display_order: 10
      }
    ]);
  });

  it('builds normalized exercise rows and relation rows from resolved IDs', () => {
    const plan = buildExerciseImportPlan({
      exercises: [
        {
          name: 'Push-up',
          slug: 'push-up',
          status: 'active',
          description: 'A bodyweight upper-body pushing exercise.',
          instructions: ['Start in a high plank.'],
          tips: [],
          contraindications: [],
          categorySlug: 'strength',
          difficulty: 'beginner',
          movementPattern: 'push',
          mechanics: 'compound',
          jointRegionSlugs: ['shoulder'],
          flagSlugs: ['beginner-friendly'],
          programming: { perSide: false, defaultDurationSeconds: 30 },
          trackingType: 'reps',
          tags: ['bodyweight'],
          isPremium: false,
          catalogVersion: 1,
          aliases: ['Press-up'],
          primaryMuscleSlugs: ['chest'],
          secondaryMuscleSlugs: [],
          stabilizerMuscleSlugs: [],
          equipmentSlugs: ['bodyweight'],
          optionalEquipmentSlugs: [],
          variationSlugs: [],
          progressionSlugs: [],
          regressionSlugs: [],
          media: []
        }
      ],
      lookups: {
        categoryIdsBySlug: new Map([['strength', 1]]),
        muscleIdsBySlug: new Map([['chest', 10]]),
        equipmentIdsBySlug: new Map([['bodyweight', 20]]),
        exerciseIdsBySlug: new Map([['push-up', 'exercise-1']])
      }
    });

    expect(plan.exercises).toEqual([
      expect.objectContaining({
        id: 'exercise-1',
        slug: 'push-up',
        category_id: 1,
        movement_pattern: 'push',
        is_premium: false,
        catalog_version: 1
      })
    ]);
    expect(plan.aliases).toEqual([
      {
        exercise_id: 'exercise-1',
        alias: 'Press-up'
      }
    ]);
    expect(plan.primaryMuscles).toEqual([
      {
        exercise_id: 'exercise-1',
        muscle_id: 10
      }
    ]);
    expect(plan.equipment).toEqual([
      {
        exercise_id: 'exercise-1',
        equipment_id: 20
      }
    ]);
  });

  it('writes sort_order for progressions and regressions, never for variations', () => {
    const exercise = (slug, links = {}) => ({
      name: slug,
      slug,
      status: 'active',
      description: 'd',
      instructions: [],
      tips: [],
      contraindications: [],
      categorySlug: 'strength',
      difficulty: 'beginner',
      movementPattern: 'pull',
      mechanics: 'compound',
      jointRegionSlugs: [],
      flagSlugs: [],
      programming: {},
      trackingType: 'reps',
      tags: [],
      isPremium: false,
      catalogVersion: 16,
      aliases: [],
      primaryMuscleSlugs: [],
      secondaryMuscleSlugs: [],
      stabilizerMuscleSlugs: [],
      equipmentSlugs: [],
      optionalEquipmentSlugs: [],
      variationSlugs: [],
      progressionSlugs: [],
      regressionSlugs: [],
      media: [],
      ...links
    });
    const plan = buildExerciseImportPlan({
      exercises: [
        exercise('pull-up', {
          variationSlugs: ['chin-up'],
          progressionSlugs: ['weighted-pull-up', 'clapping-pull-up'],
          regressionSlugs: ['chin-up']
        })
      ],
      lookups: {
        categoryIdsBySlug: new Map([['strength', 1]]),
        muscleIdsBySlug: new Map(),
        equipmentIdsBySlug: new Map(),
        exerciseIdsBySlug: new Map([
          ['pull-up', 'e1'],
          ['chin-up', 'e2'],
          ['weighted-pull-up', 'e3'],
          ['clapping-pull-up', 'e4']
        ])
      }
    });

    expect(plan.progressions).toEqual([
      { exercise_id: 'e1', progression_id: 'e3', sort_order: 0 },
      { exercise_id: 'e1', progression_id: 'e4', sort_order: 1 }
    ]);
    expect(plan.regressions).toEqual([
      { exercise_id: 'e1', regression_id: 'e2', sort_order: 0 }
    ]);
    expect(plan.variations).toEqual([
      { exercise_id: 'e1', variation_id: 'e2' }
    ]);
  });

  it('hashes a record independently of key order and sensitive to any link', () => {
    const exercise = {
      slug: 'push-up',
      aliases: ['Press-up'],
      primaryMuscleSlugs: ['chest'],
      programming: { defaultSets: 3, defaultReps: '8-15' }
    };
    const reordered = {
      programming: { defaultReps: '8-15', defaultSets: 3 },
      primaryMuscleSlugs: ['chest'],
      aliases: ['Press-up'],
      slug: 'push-up'
    };

    expect(hashExercise(reordered)).toBe(hashExercise(exercise));
    expect(
      hashExercise({ ...exercise, aliases: ['Press-up', 'Pushup'] })
    ).not.toBe(hashExercise(exercise));
    expect(
      hashExercise({ ...exercise, equipmentSlugs: ['bodyweight'] })
    ).not.toBe(hashExercise(exercise));
  });
});
