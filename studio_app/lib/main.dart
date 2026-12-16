import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:gal/gal.dart';
import 'package:image_picker/image_picker.dart';
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_android/webview_flutter_android.dart';

const int _port = 8765;

const Map<String, String> _types = {
  'html': 'text/html; charset=utf-8',
  'js': 'application/javascript; charset=utf-8',
  'css': 'text/css; charset=utf-8',
  'png': 'image/png',
  'ttf': 'font/ttf',
  'json': 'application/json',
};

/// خادم محلي صغير يقدّم ملفات الستوديو من داخل التطبيق (يعمل بلا إنترنت)
Future<void> _startServer() async {
  final server = await HttpServer.bind(InternetAddress.loopbackIPv4, _port, shared: true);
  server.listen((req) async {
    var path = Uri.decodeComponent(req.uri.path);
    if (path == '/' || path.isEmpty) path = '/index.html';
    try {
      final data = await rootBundle.load('assets/web$path');
      final ext = path.split('.').last.toLowerCase();
      req.response.headers.contentType = ContentType.parse(_types[ext] ?? 'application/octet-stream');
      req.response.add(data.buffer.asUint8List(data.offsetInBytes, data.lengthInBytes));
    } catch (_) {
      req.response.statusCode = HttpStatus.notFound;
    }
    await req.response.close();
  });
}

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await _startServer();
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
        title: 'ستوديو زول قريب',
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
  late final WebViewController _c;

  @override
  void initState() {
    super.initState();
    _c = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(const Color(0xFFF3F8FF))
      ..addJavaScriptChannel('StudioApp', onMessageReceived: (m) => _onMsg(m.message))
      ..loadRequest(Uri.parse('http://localhost:$_port/index.html'));
    final p = _c.platform;
    if (p is AndroidWebViewController) {
      // يسمح لحقول رفع الصور في الصفحة بفتح المعرض
      p.setOnShowFileSelector((params) async {
        final x = await ImagePicker().pickImage(source: ImageSource.gallery);
        return x == null ? <String>[] : <String>[Uri.file(x.path).toString()];
      });
    }
  }

  Future<String> _tmp(Map m) async {
    final data = (m['data'] as String).split(',').last;
    final name = (m['name'] as String).replaceAll(RegExp(r'[^\w\-\.]'), '_');
    final f = File('${(await getTemporaryDirectory()).path}/$name');
    await f.writeAsBytes(base64Decode(data), flush: true);
    return f.path;
  }

  Future<void> _onMsg(String raw) async {
    String res = 'ok';
    try {
      final m = jsonDecode(raw) as Map;
      final path = await _tmp(m);
      if (m['act'] == 'share') {
        await Share.shareXFiles([XFile(path)]);
      } else {
        await Gal.putImage(path, album: 'قريب');
      }
    } catch (e) {
      res = e.toString().replaceAll("'", ' ').replaceAll('\n', ' ');
    }
    await _c.runJavaScript("window.__studioDone('$res')");
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        backgroundColor: const Color(0xFFF3F8FF),
        body: SafeArea(child: WebViewWidget(controller: _c)),
      );
}
