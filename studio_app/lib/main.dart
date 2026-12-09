import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_inappwebview/flutter_inappwebview.dart';
import 'package:gal/gal.dart';
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';

// خادم محلي صغير يقدّم ملفات الستوديو من داخل التطبيق (يعمل بلا إنترنت)
final InAppLocalhostServer _server = InAppLocalhostServer(documentRoot: 'assets/web', port: 8765);

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await _server.start();
  SystemChrome.setSystemUIOverlayStyle(const SystemUiOverlayStyle(
    statusBarColor: Colors.transparent,
    statusBarIconBrightness: Brightness.dark,
  ));
  runApp(const StudioApp());
}

class StudioApp extends StatelessWidget {
  const StudioApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
        debugShowCheckedModeBanner: false,
        title: 'ستوديو قريب',
        locale: const Locale('ar'),
        theme: ThemeData(useMaterial3: true, colorSchemeSeed: const Color(0xFF2E92F5)),
        home: const StudioPage(),
      );
}

class StudioPage extends StatefulWidget {
  const StudioPage({super.key});
  @override
  State<StudioPage> createState() => _StudioPageState();
}

class _StudioPageState extends State<StudioPage> {
  /// يحفظ الصورة القادمة من الصفحة (data URL) في ملف مؤقت ويعيد مساره
  Future<String> _tmp(List args) async {
    final data = (args[0] as String).split(',').last;
    final name = (args[1] as String).replaceAll(RegExp(r'[^\w\-\.]'), '_');
    final f = File('${(await getTemporaryDirectory()).path}/$name');
    await f.writeAsBytes(base64Decode(data), flush: true);
    return f.path;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF3F8FF),
      body: SafeArea(
        child: InAppWebView(
          initialUrlRequest: URLRequest(url: WebUri('http://localhost:8765/index.html')),
          initialSettings: InAppWebViewSettings(
            javaScriptEnabled: true,
            supportZoom: false,
            useHybridComposition: true,
            allowsInlineMediaPlayback: true,
            mediaPlaybackRequiresUserGesture: false,
          ),
          onWebViewCreated: (c) {
            c.addJavaScriptHandler(
              handlerName: 'saveImage',
              callback: (args) async {
                try {
                  await Gal.putImage(await _tmp(args), album: 'قريب');
                  return 'ok';
                } catch (e) {
                  return e.toString();
                }
              },
            );
            c.addJavaScriptHandler(
              handlerName: 'shareImage',
              callback: (args) async {
                try {
                  await Share.shareXFiles([XFile(await _tmp(args))]);
                  return 'ok';
                } catch (e) {
                  return e.toString();
                }
              },
            );
          },
        ),
      ),
    );
  }
}
