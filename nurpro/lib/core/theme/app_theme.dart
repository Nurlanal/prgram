// Nurpro visual identity: dark surfaces + purple→pink gradient accent.
import 'package:flutter/material.dart';

class NurColors {
  NurColors._();

  static const purple = Color(0xFF7B2FF7);
  static const pink = Color(0xFFF107A3);
  static const bg = Color(0xFF0B0B12);
  static const surface = Color(0xFF15151F);
  static const surface2 = Color(0xFF1E1E2C);
  static const surface3 = Color(0xFF2A2A3B);
  static const text = Color(0xFFF4F2FA);
  static const textDim = Color(0xFF9A97AD);
  static const gold = Color(0xFFFFC857);

  // Timeline track colors.
  static const trackVideo = Color(0xFF3A3A55);
  static const trackPip = Color(0xFF2D6CDF);
  static const trackText = Color(0xFFE0A100);
  static const trackSticker = Color(0xFF1FB57A);
  static const trackAudio = Color(0xFF2AA9B8);
  static const trackVoice = Color(0xFFE2557A);
  static const trackEffect = Color(0xFF8E44D9);
  static const trackDoodle = Color(0xFFDB6A2B);

  static const gradient = LinearGradient(
    colors: [purple, pink],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );
}

class AppTheme {
  AppTheme._();

  static ThemeData dark() {
    final scheme = ColorScheme.fromSeed(
      seedColor: NurColors.purple,
      brightness: Brightness.dark,
      primary: NurColors.purple,
      secondary: NurColors.pink,
      surface: NurColors.surface,
    );
    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: NurColors.bg,
      appBarTheme: const AppBarTheme(
        backgroundColor: NurColors.bg,
        elevation: 0,
        centerTitle: false,
        titleTextStyle: TextStyle(fontSize: 20, fontWeight: FontWeight.w700, color: NurColors.text),
      ),
      cardTheme: CardThemeData(
        color: NurColors.surface,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        margin: EdgeInsets.zero,
      ),
      bottomSheetTheme: const BottomSheetThemeData(
        backgroundColor: NurColors.surface,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      ),
      sliderTheme: const SliderThemeData(
        activeTrackColor: NurColors.pink,
        thumbColor: Colors.white,
        inactiveTrackColor: NurColors.surface3,
        trackHeight: 3,
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: NurColors.surface2,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
      ),
      snackBarTheme: const SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        backgroundColor: NurColors.surface3,
        contentTextStyle: TextStyle(color: NurColors.text),
      ),
      chipTheme: const ChipThemeData(
        backgroundColor: NurColors.surface2,
        selectedColor: NurColors.purple,
        side: BorderSide.none,
      ),
    );
  }
}

/// A button filled with the brand gradient.
class GradientButton extends StatelessWidget {
  const GradientButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.icon,
    this.height = 48,
    this.radius = 14,
    this.expand = false,
  });

  final String label;
  final VoidCallback? onPressed;
  final IconData? icon;
  final double height;
  final double radius;
  final bool expand;

  @override
  Widget build(BuildContext context) {
    final child = Container(
      height: height,
      padding: const EdgeInsets.symmetric(horizontal: 18),
      decoration: BoxDecoration(
        gradient: onPressed == null ? null : NurColors.gradient,
        color: onPressed == null ? NurColors.surface3 : null,
        borderRadius: BorderRadius.circular(radius),
      ),
      child: Row(
        mainAxisSize: expand ? MainAxisSize.max : MainAxisSize.min,
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          if (icon != null) ...[Icon(icon, color: Colors.white, size: 20), const SizedBox(width: 8)],
          Flexible(
            child: Text(label,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 15)),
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

/// Text painted with the brand gradient.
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

/// Small gold "PRO" badge shown on premium features.
class ProBadge extends StatelessWidget {
  const ProBadge({super.key, this.small = false});
  final bool small;
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: small ? 4 : 6, vertical: small ? 1 : 2),
      decoration: BoxDecoration(
        gradient: const LinearGradient(colors: [Color(0xFFFFD86B), Color(0xFFFF9F43)]),
        borderRadius: BorderRadius.circular(6),
      ),
      child: Text('PRO',
          style: TextStyle(fontSize: small ? 8 : 10, fontWeight: FontWeight.w900, color: Colors.black)),
    );
  }
}
