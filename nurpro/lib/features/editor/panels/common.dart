// Shared building blocks for the editor's tool panels.
import 'package:flutter/material.dart';

import '../../../core/l10n/app_strings.dart';
import '../../../core/theme/app_theme.dart';
import '../editor_controller.dart';

/// Opens a tool panel as a bottom sheet that keeps the preview visible and
/// rebuilds whenever the editor changes.
Future<T?> showToolSheet<T>(
  BuildContext context, {
  required EditorController editor,
  required String title,
  required Widget Function(BuildContext) builder,
  double heightFactor = .42,
  List<Widget> actions = const [],
}) {
  return showModalBottomSheet<T>(
    context: context,
    isScrollControlled: true,
    barrierColor: Colors.black26,
    useSafeArea: true,
    builder: (ctx) => SizedBox(
      height: MediaQuery.of(ctx).size.height * heightFactor,
      child: ListenableBuilder(
        listenable: editor,
        builder: (ctx, _) => Column(children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 10, 8, 4),
            child: Row(children: [
              Expanded(child: Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700))),
              ...actions,
              IconButton(icon: const Icon(Icons.check_rounded), onPressed: () => Navigator.pop(ctx)),
            ]),
          ),
          Expanded(child: builder(ctx)),
        ]),
      ),
    ),
  ).whenComplete(editor.endEdit);
}

/// Slider with label and value text. Edits are live; one undo step per drag.
class LabeledSlider extends StatelessWidget {
  const LabeledSlider({
    super.key,
    required this.label,
    required this.value,
    required this.min,
    required this.max,
    required this.onChanged,
    this.onEnd,
    this.format,
    this.divisions,
  });
  final String label;
  final double value, min, max;
  final ValueChanged<double> onChanged;
  final VoidCallback? onEnd;
  final String Function(double)? format;
  final int? divisions;

  @override
  Widget build(BuildContext context) {
    String valueText() {
      if (format != null) return format!(value);
      // Ranges like 0..100 or -100..100 read naturally as percentages.
      if (max == 100 && (min == 0 || min == -100)) return '${value.round()}%';
      return value.round().toString();
    }

    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 6, 20, 0),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Row(children: [
          Expanded(child: Text(label, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13.5))),
          Text(valueText(), style: const TextStyle(fontSize: 13, color: NurColors.textDim, fontWeight: FontWeight.w600)),
        ]),
        SizedBox(
          height: 34,
          child: SliderTheme(
            data: SliderTheme.of(context).copyWith(
              overlayShape: SliderComponentShape.noOverlay,
              padding: const EdgeInsets.symmetric(horizontal: 10),
            ),
            child: Slider(
              value: value.clamp(min, max),
              min: min,
              max: max,
              divisions: divisions,
              onChanged: onChanged,
              onChangeEnd: (_) => onEnd?.call(),
            ),
          ),
        ),
      ]),
    );
  }
}

/// Horizontal list of selectable tiles (filters, effects, animations…).
class TileStrip<T> extends StatelessWidget {
  const TileStrip({
    super.key,
    required this.items,
    required this.selected,
    required this.label,
    required this.onTap,
    this.leading,
    this.color,
    this.height = 92,
  });
  final List<T> items;
  final bool Function(T) selected;
  final String Function(T) label;
  final void Function(T) onTap;
  final Widget Function(T)? leading;
  final Color Function(T)? color;
  final double height;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: height,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 12),
        itemCount: items.length,
        separatorBuilder: (_, __) => const SizedBox(width: 8),
        itemBuilder: (_, i) {
          final it = items[i];
          final sel = selected(it);
          return GestureDetector(
            onTap: () => onTap(it),
            child: Column(children: [
              Stack(children: [
                Container(
                  width: 58,
                  height: 58,
                  decoration: BoxDecoration(
                    color: color?.call(it) ?? NurColors.surface2,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: sel ? NurColors.ink : Colors.transparent, width: 2.5),
                  ),
                  child: Center(child: leading?.call(it)),
                ),
              ]),
              const SizedBox(height: 4),
              SizedBox(
                width: 64,
                child: Text(label(it),
                    textAlign: TextAlign.center,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(fontSize: 11, fontWeight: sel ? FontWeight.w700 : FontWeight.w500, color: sel ? NurColors.ink : NurColors.textDim)),
              ),
            ]),
          );
        },
      ),
    );
  }
}

class CategoryChips extends StatelessWidget {
  const CategoryChips({super.key, required this.items, required this.selected, required this.onSelect});
  final List<String> items;
  final String selected;
  final ValueChanged<String> onSelect;
  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 40,
      child: ListView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 12),
        children: [
          for (final c in items)
            Padding(
              padding: const EdgeInsets.only(right: 6),
              child: ChoiceChip(
                label: Text(c, style: const TextStyle(fontSize: 12)),
                selected: c == selected,
                onSelected: (_) => onSelect(c),
                showCheckmark: false,
              ),
            ),
        ],
      ),
    );
  }
}

const swatchColors = <int>[
  0xFFFFFFFF, 0xFF000000, 0xFFFF3B30, 0xFFFF9500, 0xFFFFE14D, 0xFF34C759, 0xFF00C7BE, 0xFF32ADE6,
  0xFF007AFF, 0xFF7B2FF7, 0xFFF107A3, 0xFFFF2D55, 0xFFA2845E, 0xFF8E8E93, 0xFF1C1C1E, 0x00000000,
];

class ColorRow extends StatelessWidget {
  const ColorRow({super.key, required this.selected, required this.onPick, this.colors = swatchColors});
  final int selected;
  final ValueChanged<int> onPick;
  final List<int> colors;
  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 40,
      child: ListView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 12),
        children: [
          for (final c in colors)
            GestureDetector(
              onTap: () => onPick(c),
              child: Container(
                margin: const EdgeInsets.only(right: 8),
                width: 32,
                height: 32,
                decoration: BoxDecoration(
                  color: Color(c),
                  shape: BoxShape.circle,
                  border: Border.all(color: c == selected ? NurColors.ink : NurColors.surface3, width: c == selected ? 3 : 1),
                ),
                child: (c >> 24) == 0 ? const Icon(Icons.block, size: 16, color: NurColors.textDim) : null,
              ),
            ),
        ],
      ),
    );
  }
}

void toast(BuildContext context, String msg) {
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(msg), duration: const Duration(seconds: 2)));
}

String fmtTime(double s) {
  final m = (s ~/ 60).toString().padLeft(2, '0');
  final sec = (s % 60).toStringAsFixed(1).padLeft(4, '0');
  return '$m:$sec';
}

String trOr(String key, String fallback) {
  final v = tr(key);
  return v == key ? fallback : v;
}
