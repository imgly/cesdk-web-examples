import type CreativeEditorSDK from '@cesdk/cesdk-js';
import type {
  CustomShaderChannelDefinition,
  CustomShaderPassDefinition,
  CustomShaderProgramDefinition
} from '@cesdk/cesdk-js';
import { liquidGlassDefinition } from './liquid-glass';
import { definition } from './runtime';
import {
  SHOWCASE_EFFECTS,
  isShowcaseEffect,
  showcaseEffectDefinition,
  type ShowcaseInput
} from './showcase-effects';

const COLOR_SOURCE = `void mainImage(out vec4 color, in vec2 fragCoord) {
  vec2 uv = fragCoord / iResolution.xy;
  vec3 rgb = 0.5 + 0.5 * cos(iTime + uv.xyx + vec3(0.0, 2.0, 4.0));
  color = vec4(rgb, 1.0);
}`;
const COPY_SOURCE = `void mainImage(out vec4 color, in vec2 fragCoord) {
  color = texture(iChannel0, fragCoord / iResolution.xy);
}`;
const PRESETS = [
  { id: 'color', label: 'Animated color' },
  ...Object.entries(SHOWCASE_EFFECTS).map(([id, value]) => ({
    id,
    label: value.label
  })),
  { id: 'blur', label: 'Two-pass Blur' },
  { id: 'gray-scott', label: 'Reaction-Diffusion' },
  { id: 'fluid', label: 'Fluid Simulation' },
  { id: 'liquid-glass', label: 'Liquid Glass / Backdrop' }
];
const SOURCES: Required<CustomShaderChannelDefinition>['source'][] = [
  'empty',
  'effect-input',
  'backdrop',
  'currentPass',
  'previousPass',
  'input'
];
const PROPERTIES = {
  simulationWidth: 'Simulation width (buffer pixels)',
  simulationHeight: 'Simulation height (buffer pixels)',
  simulationRate: 'Simulation rate (Hz)',
  simulationSeed: 'Simulation seed'
};
const PROPERTY_PREFIX = 'effect/custom_shader/';
const DEFAULT_SETTINGS = {
  simulationWidth: 256,
  simulationHeight: 256,
  simulationRate: 60,
  simulationSeed: 42
};

function preset(
  id: string,
  input?: ShowcaseInput
): CustomShaderProgramDefinition {
  if (isShowcaseEffect(id)) return showcaseEffectDefinition(id, input);
  if (id === 'liquid-glass') {
    return liquidGlassDefinition();
  }
  if (id === 'blur' || id === 'gray-scott' || id === 'fluid') {
    return definition(id);
  }
  return {
    passes: [{ name: 'Image', source: COLOR_SOURCE, format: 'rgba16f' }]
  };
}

export function installShaderEditor(cesdk: CreativeEditorSDK): void {
  const { block } = cesdk.engine;
  const ownedPrograms = new Set<string>();
  const pruneOwnedPrograms = () => {
    const registered = new Set(block.findAllCustomShaderPrograms());
    const used = new Set(
      block
        .findByType('//ly.img.ubq/effect/custom_shader')
        .map((id) => block.getCustomShaderProgramId(id))
    );
    for (const id of ownedPrograms) {
      if (!used.has(id)) {
        if (registered.has(id)) {
          block.removeCustomShaderProgram(id);
        }
        ownedPrograms.delete(id);
      }
    }
  };
  cesdk.i18n.setTranslations({
    en: { 'panel.shader-editor': 'Shader editor' }
  });
  cesdk.ui.registerPanel('shader-editor', ({ builder, state }) => {
    const draft = state<CustomShaderProgramDefinition>(
      'draft',
      preset('color')
    );
    const passIndex = state('pass-index', 0);
    const template = state('template', 'color');
    const starterInput = state<ShowcaseInput>('starter-input', 'backdrop');
    const application = state('application', 'replace');
    const bindings = state<Record<string, number>>('bindings', {});
    const settings = state('settings', { ...DEFAULT_SETTINGS });
    const padding = state('padding', 24);
    const busy = state('busy', false);
    const message = state(
      'message',
      'Edit a draft, select one block or group, then compile and apply.'
    );
    const selected = block.findAllSelected();
    const owner = selected.length === 1 ? selected[0] : undefined;
    const canApply = owner !== undefined && block.supportsEffects(owner);
    const existing =
      owner === undefined || !canApply
        ? []
        : block
            .getEffects(owner)
            .filter(
              (id) => block.getType(id) === '//ly.img.ubq/effect/custom_shader'
            );
    const selectedEffect = state('selected-effect', '');
    const effect = existing.includes(Number(selectedEffect.value))
      ? Number(selectedEffect.value)
      : existing[0];
    const run = async (action: () => void) => {
      if (busy.value) {
        return;
      }
      busy.setValue(true);
      message.setValue('Compiling…');
      try {
        // Give the panel a frame to show pending before the synchronous compiler starts.
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => resolve())
        );
        action();
      } catch (error) {
        message.setValue(
          error instanceof Error ? error.message : String(error)
        );
      } finally {
        busy.setValue(false);
      }
    };
    const reset = (
      program: CustomShaderProgramDefinition,
      automaticSize = false
    ) => {
      draft.setValue(program);
      passIndex.setValue(0);
      bindings.setValue({});
      settings.setValue({
        ...DEFAULT_SETTINGS,
        ...(automaticSize ? { simulationWidth: 0, simulationHeight: 0 } : {})
      });
      padding.setValue(24);
      message.setValue(
        'Draft ready. Compile and apply; choose Add another shader to extend an existing stack.'
      );
    };
    builder.Text('target', {
      content: canApply
        ? `Selected: ${
            block.getName(owner!) || block.getType(owner!).split('/').pop()
          }`
        : 'Select exactly one block or group that supports effects.'
    });
    builder.Select('template', {
      inputLabel: 'Starter shader',
      values: [...PRESETS, { id: 'loaded', label: 'Loaded shader' }],
      value: PRESETS.find(({ id }) => id === template.value) ?? {
        id: 'loaded',
        label: 'Loaded shader'
      },
      isDisabled: busy.value,
      setValue: ({ id }) => {
        if (id !== 'loaded') {
          template.setValue(id);
          if (isShowcaseEffect(id))
            starterInput.setValue(SHOWCASE_EFFECTS[id].input);
          reset(preset(id), isShowcaseEffect(id));
        }
      }
    });
    builder.Button('new', {
      label: 'Reset starter draft',
      isDisabled: busy.value || template.value === 'loaded',
      onClick: () =>
        reset(
          preset(
            template.value,
            isShowcaseEffect(template.value) ? starterInput.value : undefined
          ),
          isShowcaseEffect(template.value)
        )
    });
    if (isShowcaseEffect(template.value)) {
      const choices = [
        { id: 'backdrop', label: 'Backdrop behind the block' },
        { id: 'effect-input', label: 'Block or composed group input' }
      ];
      builder.Select('starter-input', {
        inputLabel: 'Starter input (resets draft)',
        values: choices,
        value: choices.find(({ id }) => id === starterInput.value)!,
        isDisabled: busy.value,
        setValue: ({ id }) => {
          starterInput.setValue(id as ShowcaseInput);
          reset(preset(template.value, id as ShowcaseInput), true);
        }
      });
      builder.Text('starter-description', {
        content: SHOWCASE_EFFECTS[template.value].description
      });
    }
    if (existing.length > 1) {
      const values = existing.map((id, index) => ({
        id: String(id),
        label: `Shader ${index + 1}: ${block.getCustomShaderProgramId(id)}`
      }));
      builder.Select('existing', {
        inputLabel: 'Effect to edit',
        values,
        value: values.find(({ id }) => id === String(effect))!,
        isDisabled: busy.value,
        setValue: ({ id }) => selectedEffect.setValue(id)
      });
    }
    builder.Button('load', {
      label: 'Load selected shader',
      isDisabled: busy.value || effect === undefined,
      onClick: () => {
        if (owner === undefined || effect === undefined) {
          return;
        }
        draft.setValue(
          block.getCustomShaderProgram(block.getCustomShaderProgramId(effect))
        );
        template.setValue('loaded');
        application.setValue('replace');
        passIndex.setValue(0);
        bindings.setValue(
          Object.fromEntries(
            block
              .getCustomShaderInputs(effect)
              .map(({ name, source }) => [name, source])
          )
        );
        settings.setValue(
          Object.fromEntries(
            Object.keys(PROPERTIES).map((key) => [
              key,
              block.getInt(effect, PROPERTY_PREFIX + key)
            ])
          ) as typeof settings.value
        );
        padding.setValue(
          block.getFloat(effect, PROPERTY_PREFIX + 'backdropPadding')
        );
        message.setValue(
          'Loaded a private draft. Applying replaces only this effect; other users of its program stay unchanged. Existing effect keyframes are retained.'
        );
      }
    });
    if (existing.length > 0) {
      const operations = [
        { id: 'replace', label: 'Replace selected shader' },
        { id: 'append', label: 'Add another shader' }
      ];
      builder.Select('application', {
        inputLabel: 'Apply mode',
        values: operations,
        value: operations.find(({ id }) => id === application.value)!,
        isDisabled: busy.value,
        setValue: ({ id }) => application.setValue(id)
      });
      builder.Text('effect-count', {
        content: `${existing.length} shader effect${
          existing.length === 1 ? '' : 's'
        } on this block. Effects run in stack order.`
      });
    }
    const index = Math.min(passIndex.value, draft.value.passes.length - 1);
    const current = draft.value.passes[index];
    const updatePass = (changes: Partial<CustomShaderPassDefinition>) => {
      draft.setValue({
        ...draft.value,
        passes: draft.value.passes.map((pass, i) =>
          i === index ? { ...pass, ...changes } : pass
        )
      });
    };
    const passes = draft.value.passes.map((pass, i) => ({
      id: String(i),
      label: pass.name
    }));
    builder.Section('program', {
      title: 'Program',
      children: () => {
        builder.TextArea('common', {
          inputLabel: 'Common GLSL (all passes)',
          value: draft.value.commonSource ?? '',
          isDisabled: busy.value,
          setValue: (commonSource) =>
            draft.setValue({ ...draft.value, commonSource })
        });
        builder.Select('pass', {
          inputLabel: 'Pass',
          values: passes,
          value: passes[index],
          isDisabled: busy.value,
          setValue: ({ id }) => passIndex.setValue(Number(id))
        });
        builder.Button('add-pass', {
          label: 'Add buffer before Image',
          isDisabled: busy.value,
          onClick: () => {
            const next = [...draft.value.passes];
            let suffix = 1;
            while (next.some((pass) => pass.name === `Buffer${suffix}`)) {
              suffix++;
            }
            next.splice(next.length - 1, 0, {
              name: `Buffer${suffix}`,
              source: COPY_SOURCE,
              format: 'rgba16f',
              channels: [{ source: 'effect-input' }]
            });
            draft.setValue({ ...draft.value, passes: next });
            passIndex.setValue(next.length - 2);
          }
        });
        builder.Button('remove-pass', {
          label: 'Remove this buffer',
          isDisabled: busy.value || index === passes.length - 1,
          onClick: () => {
            draft.setValue({
              ...draft.value,
              passes: draft.value.passes.filter((_, i) => i !== index)
            });
            passIndex.setValue(0);
          }
        });
        builder.TextInput('pass-name', {
          inputLabel: 'Pass name (last pass must be Image)',
          value: current.name,
          isDisabled: busy.value || index === passes.length - 1,
          setValue: (name) => updatePass({ name })
        });
        builder.TextArea('source', {
          inputLabel: 'GLSL ES · mainImage',
          value: current.source,
          isDisabled: busy.value,
          setValue: (source) => updatePass({ source })
        });
        const formats = [{ id: 'rgba16f', label: 'rgba16f' }];
        builder.Select('format', {
          inputLabel: 'Framebuffer format',
          values: formats,
          value: {
            id: current.format ?? 'rgba16f',
            label: current.format ?? 'rgba16f'
          },
          isDisabled: busy.value,
          setValue: ({ id }) =>
            updatePass({ format: id as CustomShaderPassDefinition['format'] })
        });
        for (const dimension of ['width', 'height'] as const) {
          builder.NumberInput(`pass-${dimension}`, {
            inputLabel: `Pass ${dimension} (0 = automatic)`,
            value: current[dimension] ?? 0,
            step: 1,
            isDisabled: busy.value,
            setValue: (value) => updatePass({ [dimension]: value })
          });
        }
      }
    });
    builder.Section('channels', {
      title: 'Channels',
      children: () => {
        for (const channelIndex of [0, 1, 2, 3]) {
          const channel = current.channels?.[channelIndex] ?? {
            source: 'empty'
          };
          const updateChannel = (next: CustomShaderChannelDefinition) => {
            const channels = [...(current.channels ?? [])] as NonNullable<
              CustomShaderPassDefinition['channels']
            >;
            channels[channelIndex] = next;
            updatePass({ channels });
          };
          const values = SOURCES.map((id) => ({ id, label: id }));
          builder.Select(`channel-${channelIndex}`, {
            inputLabel: `iChannel${channelIndex}`,
            values,
            value: values.find(({ id }) => id === (channel.source ?? 'empty'))!,
            isDisabled: busy.value,
            setValue: ({ id }) =>
              updateChannel({
                ...channel,
                source: id as CustomShaderChannelDefinition['source'],
                name: ''
              })
          });
          if (
            channel.source === 'input' ||
            channel.source === 'currentPass' ||
            channel.source === 'previousPass'
          ) {
            builder.TextInput(`channel-name-${channelIndex}`, {
              inputLabel: 'Input / pass name',
              value: channel.name ?? '',
              isDisabled: busy.value,
              setValue: (name) => updateChannel({ ...channel, name })
            });
          }
          for (const [key, options] of [
            ['filter', ['nearest', 'linear']],
            ['wrap', ['clamp', 'repeat']]
          ] as const) {
            const choices = options.map((id) => ({ id, label: id }));
            builder.Select(`channel-${channelIndex}-${key}`, {
              inputLabel: `Channel ${channelIndex} ${key}`,
              values: choices,
              value: choices.find(
                ({ id }) =>
                  id ===
                  (channel[key] ?? (key === 'filter' ? 'linear' : 'clamp'))
              )!,
              isDisabled: busy.value,
              setValue: ({ id }) => updateChannel({ ...channel, [key]: id })
            });
          }
        }
        builder.Text('channel-help', {
          content:
            'currentPass reads an earlier pass; previousPass enables deterministic feedback. effect-input samples the block or composed group. backdrop samples content behind it. Map Backdrop UV using iBackdropDomain.'
        });
      }
    });
    const inputNames = [
      ...new Set(
        draft.value.passes.flatMap((pass) =>
          (pass.channels ?? [])
            .filter((channel) => channel?.source === 'input')
            .map((channel) => channel!.name ?? '')
        )
      )
    ];
    if (inputNames.length > 0) {
      const fills = block
        .findAll()
        .filter((id) =>
          ['//ly.img.ubq/fill/image', '//ly.img.ubq/fill/video'].includes(
            block.getType(id)
          )
        );
      const values = [
        { id: '', label: 'Choose an image or video fill' },
        ...fills.map((id, i) => ({
          id: String(id),
          label:
            block.getName(id) ||
            `${block.getType(id).split('/').pop()} ${i + 1}`
        }))
      ];
      builder.Section('inputs', {
        title: 'Named media inputs',
        children: () => {
          for (const name of inputNames) {
            builder.Select(`input-${name}`, {
              inputLabel: name || '(enter an input name above)',
              values,
              value:
                values.find(({ id }) => id === String(bindings.value[name])) ??
                values[0],
              isDisabled: busy.value,
              setValue: ({ id }) =>
                bindings.setValue({ ...bindings.value, [name]: Number(id) })
            });
          }
        }
      });
    }
    builder.Section('evaluation', {
      title: 'Evaluation',
      children: () => {
        for (const key of Object.keys(
          PROPERTIES
        ) as (keyof typeof PROPERTIES)[]) {
          builder.NumberInput(key, {
            inputLabel: PROPERTIES[key],
            value: settings.value[key],
            step: 1,
            isDisabled: busy.value,
            setValue: (value) =>
              settings.setValue({ ...settings.value, [key]: value })
          });
        }
        builder.NumberInput('padding', {
          inputLabel: 'Backdrop padding (owner units)',
          value: padding.value,
          isDisabled: busy.value,
          setValue: (value) => padding.setValue(value)
        });
        builder.Text('clock-help', {
          content:
            'iTime = page seconds; iLocalTime = owner seconds. Only previousPass channels need replay. Simulation dimensions stay fixed; an automatic Image pass follows native preview/export resolution.'
        });
      }
    });
    builder.Text('status', { content: message.value });
    builder.Button('apply', {
      label: busy.value ? 'Compiling…' : 'Compile & apply to selection',
      color: 'accent',
      isDisabled: busy.value || !canApply,
      onClick: () => {
        void run(() => {
          const selection = block.findAllSelected();
          if (
            owner === undefined ||
            selection.length !== 1 ||
            selection[0] !== owner ||
            !block.supportsEffects(owner)
          ) {
            throw new Error(
              'Selection changed. Select one block or group and apply again.'
            );
          }
          const replacing = application.value === 'append' ? undefined : effect;
          const programId = `shader-editor/${crypto.randomUUID()}`;
          pruneOwnedPrograms();
          block.registerCustomShaderProgram(programId, draft.value);
          let candidate: number | undefined;
          let copiedInputs: number[] = [];
          let committed = false;
          const group = block.getType(owner) === '//ly.img.ubq/group';
          const wasEnabled =
            group && block.getBool(owner, 'group/effectsEnabled');
          try {
            candidate =
              replacing === undefined
                ? block.createEffect('custom_shader')
                : block.duplicate(replacing, false);
            if (replacing !== undefined) {
              const originalInputs = new Set(
                block
                  .getCustomShaderInputs(replacing)
                  .map(({ source }) => source)
              );
              copiedInputs = [
                ...new Set(
                  block
                    .getCustomShaderInputs(candidate)
                    .map(({ source }) => source)
                )
              ].filter((source) => !originalInputs.has(source));
            }
            block.setCustomShaderProgram(candidate, programId);
            for (const key of Object.keys(
              PROPERTIES
            ) as (keyof typeof PROPERTIES)[]) {
              block.setInt(
                candidate,
                PROPERTY_PREFIX + key,
                settings.value[key]
              );
            }
            block.setFloat(
              candidate,
              PROPERTY_PREFIX + 'backdropPadding',
              padding.value
            );
            block.setCustomShaderInputs(
              candidate,
              inputNames.map((name) => {
                const source = bindings.value[name];
                if (!name || !source || !block.isValid(source)) {
                  throw new Error(
                    `Choose an image/video fill for input '${name}'.`
                  );
                }
                return { name, source };
              })
            );
            if (group) {
              block.setBool(owner, 'group/effectsEnabled', true);
            }
            const effects = block.getEffects(owner);
            if (replacing === undefined) {
              block.appendEffect(owner, candidate);
            } else {
              block.insertEffect(owner, candidate, effects.indexOf(replacing));
              block.removeEffect(owner, effects.indexOf(replacing) + 1);
            }
            committed = true;
            selectedEffect.setValue(String(candidate));
            application.setValue('replace');
            if (replacing !== undefined) {
              const sharedEffect = block
                .findAll()
                .some(
                  (id) =>
                    block.supportsEffects(id) &&
                    block.getEffects(id).includes(replacing)
                );
              if (!sharedEffect) {
                block.destroy(replacing);
              }
            }
            ownedPrograms.add(programId);
            pruneOwnedPrograms();
            message.setValue(
              'Compiled and applied. Preview, timeline seeking and video export now use this shader.'
            );
          } finally {
            if (!committed) {
              if (candidate !== undefined && block.isValid(candidate)) {
                block.destroy(candidate);
              }
              if (group) {
                block.setBool(owner, 'group/effectsEnabled', wasEnabled);
              }
              block.removeCustomShaderProgram(programId);
            }
            // Effect duplication copies media inputs; this draft keeps the original live bindings.
            for (const source of copiedInputs) {
              if (block.isValid(source)) {
                block.destroy(source);
              }
            }
          }
        });
      }
    });
  });
  cesdk.ui.registerComponent('shader-editor-button', ({ builder }) => {
    builder.Button('open', {
      label: 'Shader editor',
      isActive: cesdk.panels.getState('shader-editor').status !== 'closed',
      onClick: () => {
        cesdk.panels.close('//ly.img.panel/assetLibrary');
        cesdk.panels.close('shader-demo');
        cesdk.panels.open('shader-editor');
      }
    });
  });
  cesdk.ui.setComponentOrder({ in: 'ly.img.dock' }, [
    ...cesdk.ui.getComponentOrder({ in: 'ly.img.dock' }),
    'shader-editor-button'
  ]);
}
