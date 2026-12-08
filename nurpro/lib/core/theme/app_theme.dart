// Nurpro visual identity: soft light surfaces, white rounded cards on a pale
// mint backdrop, deep navy "ink" for primary controls and a violet→orchid
// accent for media tracks.
import 'package:flutter/material.dart';

class NurColors {
  NurColors._();

  // Accents.
  static const purple = Color(0xFF7C5CFF); // violet accent
  static const pink = Color(0xFFB45CF0); // orchid accent / selection highlight
  static const ink = Color(0xFF1D2133); // navy: primary buttons, pills, active controls
  static const gold = Color(0xFFF5A524);
  static const success = Color(0xFF22C55E);

  // Surfaces.
  static const bg = Color(0xFFF1F3F7); // page background
  static const mint = Color(0xFFE6F3D6); // editor lower area
  static const mintLight = Color(0xFFF3F9EC);
  static const surface = Color(0xFFFFFFFF); // cards and sheets
  static const surface2 = Color(0xFFF2F4F8); // inputs, chips, tiles
  static const surface3 = Color(0xFFE3E7EF); // borders, inactive tracks
  static const preview = Color(0xFF15161C); // behind video

  // Text.
  static const text = Color(0xFF1B1E2B);
  static const textDim = Color(0xFF8B90A3);

  // Timeline track colors.
  static const trackVideo = Color(0xFF2B2F45);
  static const trackPip = Color(0xFF5B8DEF);
  static const trackText = Color(0xFFF0A020);
  static const trackSticker = Color(0xFF2BB673);
  static const trackAudio = Color(0xFF8F6BFF);
  static const trackVoice = Color(0xFFC77DFF);
  static const trackEffect = Color(0xFF6C5CE7);
  static const trackDoodle = Color(0xFFE07A3F);

  static const gradient = LinearGradient(
    colors: [purple, Color(0xFFD48CFF)],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );

  /// Soft backdrop used behind the editor and home.
  static const backdrop = LinearGradient(
    colors: [Color(0xFFF4F6FA), mint],
    begin: Alignment.topCenter,
    end: Alignment.bottomCenter,
  );

  static List<BoxShadow> get softShadow => [
        BoxShadow(color: const Color(0xFF1D2133).withValues(alpha: .06), blurRadius: 24, offset: const Offset(0, 8)),
      ];
}

class AppTheme {
  AppTheme._();

  static ThemeData light() {
    final scheme = ColorScheme.fromSeed(
      seedColor: NurColors.purple,
      brightness: Brightness.light,
      primary: NurColors.ink,
      onPrimary: Colors.white,
      secondary: NurColors.purple,
      surface: NurColors.surface,
      onSurface: NurColors.text,
    );
    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: NurColors.bg,
      fontFamily: null,
      iconTheme: const IconThemeData(color: NurColors.text),
      dividerColor: NurColors.surface3,
      appBarTheme: const AppBarTheme(
        backgroundColor: NurColors.bg,
        foregroundColor: NurColors.text,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        centerTitle: false,
        titleTextStyle: TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: NurColors.text),
      ),
      cardTheme: CardThemeData(
        color: NurColors.surface,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
        margin: EdgeInsets.zero,
      ),
      bottomSheetTheme: const BottomSheetThemeData(
        backgroundColor: NurColors.surface,
        surfaceTintColor: Colors.transparent,
        showDragHandle: true,
        dragHandleColor: NurColors.surface3,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(28))),
      ),
      sliderTheme: SliderThemeData(
        activeTrackColor: NurColors.ink,
        inactiveTrackColor: NurColors.surface3,
        thumbColor: NurColors.ink,
        overlayColor: NurColors.ink.withValues(alpha: .08),
        trackHeight: 4,
        thumbShape: const _RingThumb(),
      ),
      switchTheme: SwitchThemeData(
        thumbColor: WidgetStateProperty.resolveWith((s) => Colors.white),
        trackColor: WidgetStateProperty.resolveWith(
            (s) => s.contains(WidgetState.selected) ? NurColors.ink : NurColors.surface3),
        trackOutlineColor: WidgetStateProperty.all(Colors.transparent),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: NurColors.surface,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
      ),
      popupMenuTheme: PopupMenuThemeData(
        color: NurColors.surface,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      ),
      snackBarTheme: const SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        backgroundColor: NurColors.ink,
        contentTextStyle: TextStyle(color: Colors.white),
      ),
      chipTheme: ChipThemeData(
        backgroundColor: NurColors.surface2,
        selectedColor: NurColors.ink,
        labelStyle: const TextStyle(color: NurColors.text, fontWeight: FontWeight.w600),
        secondaryLabelStyle: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600),
        side: BorderSide.none,
        shape: const StadiumBorder(),
        showCheckmark: false,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: NurColors.surface2,
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide.none),
      ),
      textButtonTheme: TextButtonThemeData(style: TextButton.styleFrom(foregroundColor: NurColors.ink)),
      progressIndicatorTheme: const ProgressIndicatorThemeData(color: NurColors.purple),
      listTileTheme: const ListTileThemeData(iconColor: NurColors.text),
    );
  }
}

/// Navy slider thumb with a white ring (as in the design reference).
class _RingThumb extends SliderComponentShape {
  const _RingThumb();
  @override
  Size getPreferredSize(bool isEnabled, bool isDiscrete) => const Size(20, 20);
  @override
  void paint(PaintingContext context, Offset center,
      {required Animation<double> activationAnimation,
      required Animation<double> enableAnimation,
      required bool isDiscrete,
      required TextPainter labelPainter,
      required RenderBox parentBox,
      required SliderThemeData sliderTheme,
      required TextDirection textDirection,
      required double value,
      required double textScaleFactor,
      required Size sizeWithOverflow}) {
    final c = context.canvas;
    c.drawCircle(center + const Offset(0, 1), 10, Paint()..color = const Color(0x22000000)..maskFilter = const MaskFilter.blur(BlurStyle.normal, 2));
    c.drawCircle(center, 10, Paint()..color = Colors.white);
    c.drawCircle(center, 7, Paint()..color = sliderTheme.thumbColor ?? NurColors.ink);
  }
}

/// Primary action: navy pill (white text). `light` makes a soft grey pill.
class GradientButton extends StatelessWidget {
  const GradientButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.icon,
    this.height = 48,
    this.radius = 24,
    this.expand = false,
    this.light = false,
  });

  final String label;
  final VoidCallback? onPressed;
  final IconData? icon;
  final double height;
  final double radius;
  final bool expand;
  final bool light;

  @override
  Widget build(BuildContext context) {
    final fg = light ? NurColors.text : Colors.white;
    final child = Container(
      height: height,
      padding: const EdgeInsets.symmetric(horizontal: 20),
      decoration: BoxDecoration(
        color: onPressed == null ? NurColors.surface3 : (light ? NurColors.surface2 : NurColors.ink),
        borderRadius: BorderRadius.circular(radius),
      ),
      child: Row(
        mainAxisSize: expand ? MainAxisSize.max : MainAxisSize.min,
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          if (icon != null) ...[Icon(icon, color: fg, size: 20), const SizedBox(width: 8)],
          Flexible(
            child: Text(label,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(color: fg, fontWeight: FontWeight.w700, fontSize: 15)),
          ),
        ],
      ),
    );
    return Material(
      color: Colors.transparent,
      child: InkWell(borderRadius: BorderRadius.circular(radius), onTap: onPressed, child: child),
    );
  }
}

/// Text painted with the accent gradient.
class GradientText extends StatelessWidget {
  const GradientText(this.text, {super.key, this.style});
  final String text;
  final TextStyle? style;

  @override
  Widget build(BuildContext context) {
    return ShaderMask(
      shaderCallback: (r) => NurColors.gradient.createShader(r),
      blendMode: BlendMode.srcIn,
      child: Text(text, style: style),
    );
  }
}

/// Small navy pill with white text (time codes, filter names, ratio picker).
class InkPill extends StatelessWidget {
  const InkPill(this.text, {super.key, this.icon, this.trailing, this.onTap, this.light = false, this.fontSize = 13});
  final String text;
  final IconData? icon, trailing;
  final VoidCallback? onTap;
  final bool light;
  final double fontSize;

  @override
  Widget build(BuildContext context) {
    final fg = light ? NurColors.text : Colors.white;
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        decoration: BoxDecoration(
          color: light ? NurColors.surface2 : NurColors.ink,
          borderRadius: BorderRadius.circular(20),
        ),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          if (icon != null) ...[Icon(icon, size: 15, color: fg), const SizedBox(width: 5)],
          Text(text, style: TextStyle(color: fg, fontWeight: FontWeight.w700, fontSize: fontSize)),
          if (trailing != null) ...[const SizedBox(width: 3), Icon(trailing, size: 16, color: fg)],
        ]),
      ),
    );
  }
}
