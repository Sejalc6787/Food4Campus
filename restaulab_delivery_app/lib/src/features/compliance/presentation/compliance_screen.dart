import 'dart:io';

import 'package:flutter/material.dart';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';

import '../../../core/network/api_client.dart';
import '../../../core/storage/session_store.dart';
import '../../../shared/widgets/section_card.dart';
import '../../dashboard/presentation/home_screen.dart';

class ComplianceScreen extends ConsumerStatefulWidget {
  const ComplianceScreen({super.key});

  static const route = '/compliance';

  @override
  ConsumerState<ComplianceScreen> createState() => _ComplianceScreenState();
}

class _ComplianceScreenState extends ConsumerState<ComplianceScreen> {
  final name = TextEditingController();
  final email = TextEditingController();
  final vehicleType = TextEditingController(text: 'Bike');
  final vehicleNumber = TextEditingController();
  final aadhaar = TextEditingController();
  final pan = TextEditingController();
  final drivingLicense = TextEditingController();
  final rc = TextEditingController();
  final insurance = TextEditingController();
  final puc = TextEditingController();
  final bankUpi = TextEditingController();
  final profilePhoto = TextEditingController();
  final addressProof = TextEditingController();
  final emergencyContact = TextEditingController();
  final _picker = ImagePicker();
  final uploadedFiles = <String, String>{};
  final localImagePaths = <String, String>{};
  final uploadingDocuments = <String>{};
  bool foodHandling = false;
  bool appConsent = false;
  bool loading = true;
  bool saving = false;
  bool _hasHydratedForm = false;
  bool _forceNextHydration = false;
  String? error;
  String statusText = 'Checking verification status...';

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    for (final controller in [
      name,
      email,
      vehicleType,
      vehicleNumber,
      aadhaar,
      pan,
      drivingLicense,
      rc,
      insurance,
      puc,
      bankUpi,
      profilePhoto,
      addressProof,
      emergencyContact,
    ]) {
      controller.dispose();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      appBar: AppBar(title: const Text('Partner Verification')),
      body: SafeArea(
        child: loading
            ? const Center(child: CircularProgressIndicator())
            : ListView(
                padding: const EdgeInsets.all(18),
                children: [
                  Align(
                    alignment: Alignment.centerLeft,
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(16),
                      child: Image.asset(
                        'assets/branding/food4campus_logo_concept.png',
                        width: 72,
                        height: 72,
                        fit: BoxFit.cover,
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'Complete delivery partner verification',
                    style: theme.textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(statusText),
                  const SizedBox(height: 18),
                  if (error != null) ...[
                    Text(
                      error!,
                      style: TextStyle(
                        color: theme.colorScheme.error,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 12),
                  ],
                  SectionCard(
                    child: Column(
                      children: [
                        _field(name, 'Full name'),
                        _field(email, 'Email optional'),
                        _field(vehicleType, 'Vehicle type'),
                        _field(vehicleNumber, 'Vehicle number'),
                      ],
                    ),
                  ),
                  const SizedBox(height: 14),
                  SectionCard(
                    child: Column(
                      children: [
                        _documentField('AADHAAR', aadhaar, 'Aadhaar number'),
                        _documentField('PAN', pan, 'PAN number'),
                        _documentField(
                          'DRIVING_LICENSE',
                          drivingLicense,
                          'Driving licence number',
                        ),
                        _documentField('VEHICLE_RC', rc, 'Vehicle RC number'),
                        _documentField(
                          'VEHICLE_INSURANCE',
                          insurance,
                          'Vehicle insurance number',
                        ),
                        _documentField('PUC', puc, 'PUC certificate number'),
                        _documentField(
                          'BANK_UPI',
                          bankUpi,
                          'Bank account / UPI ID',
                        ),
                        _documentField(
                          'PROFILE_PHOTO',
                          profilePhoto,
                          'Profile photo / selfie',
                          textRequired: false,
                        ),
                        _documentField(
                          'ADDRESS_PROOF',
                          addressProof,
                          'Address proof',
                          textRequired: false,
                        ),
                        _documentField(
                          'EMERGENCY_CONTACT',
                          emergencyContact,
                          'Emergency contact',
                          allowUpload: false,
                        ),
                        CheckboxListTile(
                          contentPadding: EdgeInsets.zero,
                          value: foodHandling,
                          onChanged: (value) =>
                              setState(() => foodHandling = value ?? false),
                          title: const Text(
                            'Food handling / hygiene acknowledged',
                          ),
                        ),
                        CheckboxListTile(
                          contentPadding: EdgeInsets.zero,
                          value: appConsent,
                          onChanged: (value) =>
                              setState(() => appConsent = value ?? false),
                          title: const Text(
                            'Location, notification, and background-location consent',
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 18),
                  FilledButton(
                    onPressed: saving ? null : _submit,
                    child: Text(saving ? 'Submitting...' : 'Submit for review'),
                  ),
                  TextButton(
                    onPressed: _load,
                    child: const Text('Refresh approval status'),
                  ),
                ],
              ),
      ),
    );
  }

  Widget _field(TextEditingController controller, String label) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: TextField(
        controller: controller,
        decoration: InputDecoration(labelText: label),
      ),
    );
  }

  Widget _documentField(
    String documentType,
    TextEditingController controller,
    String label, {
    bool allowUpload = true,
    bool textRequired = true,
  }) {
    final uploadedUrl = uploadedFiles[documentType];
    final localPath = localImagePaths[documentType];
    final isUploading = uploadingDocuments.contains(documentType);
    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          TextField(
            controller: controller,
            decoration: InputDecoration(
              labelText: textRequired ? label : '$label details optional',
            ),
          ),
          if (allowUpload) ...[
            const SizedBox(height: 8),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: isUploading
                        ? null
                        : () => _pickAndUploadDocument(documentType),
                    icon: isUploading
                        ? const SizedBox(
                            width: 16,
                            height: 16,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : const Icon(Icons.upload_file),
                    label: Text(isUploading ? 'Uploading...' : 'Upload image'),
                  ),
                ),
                if (uploadedUrl != null) ...[
                  const SizedBox(width: 10),
                  const Icon(Icons.check_circle, color: Colors.green),
                ],
              ],
            ),
            if (localPath != null) ...[
              const SizedBox(height: 8),
              ClipRRect(
                borderRadius: BorderRadius.circular(10),
                child: Image.file(
                  File(localPath),
                  height: 92,
                  width: 128,
                  fit: BoxFit.cover,
                ),
              ),
            ],
            if (uploadedUrl != null) ...[
              const SizedBox(height: 6),
              Text(
                'Uploaded successfully',
                style: TextStyle(
                  color: Theme.of(context).colorScheme.primary,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ],
        ],
      ),
    );
  }

  Future<void> _load() async {
    setState(() {
      loading = true;
      error = null;
    });
    try {
      final response = await ref
          .read(apiClientProvider)
          .getJson('/delivery/compliance');
      final data = _map(response['data']);
      final partner = await _syncLocalNameIfNeeded(_map(data['partner']));
      final vehicle = _map(data['vehicle']);
      final documents = _list(data['documents']);
      final compliance = _map(data['compliance']);
      final shouldHydrateFields = !_hasHydratedForm || _forceNextHydration;
      if (shouldHydrateFields) {
        _hydratePartnerFields(partner);
        _hydrateVehicleFields(vehicle);
        _hydrateDocumentFields(documents);
        _hasHydratedForm = true;
        _forceNextHydration = false;
      }
      if (partner['isActive'] == true && partner['isVerified'] == true) {
        if (!mounted) return;
        context.go(HomeScreen.route);
        return;
      }
      final pending = _list(compliance['pendingTypes']);
      statusText = pending.isEmpty
          ? 'Submitted. Waiting for admin approval.'
          : 'Pending: ${pending.join(', ')}';
    } catch (err) {
      error = _friendlyError(err);
      statusText = 'Unable to check approval status.';
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  Future<Map<String, dynamic>> _syncLocalNameIfNeeded(
    Map<String, dynamic> partner,
  ) async {
    final localName = (await ref.read(sessionStoreProvider).readName())?.trim();
    if (localName == null || localName.isEmpty) return partner;

    final phone = '${partner['phone'] ?? ''}'.trim();
    final serverName = '${partner['name'] ?? ''}'.trim();
    if (serverName.isNotEmpty && serverName != phone) return partner;

    try {
      final response = await ref
          .read(apiClientProvider)
          .patchJson('/delivery/profile', body: {'name': localName});
      final updatedPartner = _map(_map(response['data'])['partner']);
      if (updatedPartner.isEmpty) return partner;
      return {...partner, ...updatedPartner};
    } catch (_) {
      return partner;
    }
  }

  Future<void> _submit() async {
    if (!foodHandling || !appConsent) {
      setState(
        () => error = 'Please accept hygiene and app permission consent.',
      );
      return;
    }
    if (name.text.trim().isEmpty ||
        aadhaar.text.trim().isEmpty ||
        pan.text.trim().isEmpty) {
      setState(() => error = 'Name, Aadhaar, and PAN are required.');
      return;
    }
    if (uploadedFiles['PROFILE_PHOTO'] == null ||
        uploadedFiles['ADDRESS_PROOF'] == null) {
      setState(
        () => error =
            'Please upload profile photo/selfie and address proof image.',
      );
      return;
    }

    setState(() {
      saving = true;
      error = null;
    });

    try {
      final response = await ref
          .read(apiClientProvider)
          .postJson(
            '/delivery/compliance',
            body: {
              'name': name.text.trim(),
              'email': email.text.trim(),
              'vehicle': {
                'vehicleType': vehicleType.text.trim(),
                'vehicleNumber': vehicleNumber.text.trim(),
                'licenseNumber': drivingLicense.text.trim(),
                'insuranceNumber': insurance.text.trim(),
              },
              'documents': [
                _doc('AADHAAR', aadhaar),
                _doc('PAN', pan),
                _doc('DRIVING_LICENSE', drivingLicense),
                _doc('VEHICLE_RC', rc),
                _doc('VEHICLE_INSURANCE', insurance),
                _doc('PUC', puc),
                _doc('BANK_UPI', bankUpi),
                _doc('PROFILE_PHOTO', profilePhoto),
                _doc('ADDRESS_PROOF', addressProof),
                _doc('EMERGENCY_CONTACT', emergencyContact),
                _doc('FOOD_HANDLING', 'Acknowledged'),
                _doc('APP_CONSENT', 'Accepted'),
              ],
            },
          );
      if (!mounted) return;
      final data = _map(response['data']);
      _hydratePartnerFields(_map(data['partner']));
      _hydrateVehicleFields(_map(data['vehicle']));
      _hydrateDocumentFields(_list(data['documents']));
      setState(() {
        _hasHydratedForm = true;
        _forceNextHydration = true;
        statusText = 'Submitted. Admin will review and approve your account.';
      });
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Compliance submitted for admin review')),
      );
    } catch (err) {
      if (!mounted) return;
      setState(() => error = _friendlyError(err));
    } finally {
      if (mounted) setState(() => saving = false);
    }
  }

  Map<String, dynamic> _doc(String type, Object value) {
    final text = value is TextEditingController ? value.text : '$value';
    final uploadedUrl = uploadedFiles[type];
    final savedText = text.trim();
    return {
      'documentType': type,
      'documentNumber': savedText.isNotEmpty ? savedText : uploadedUrl,
      'fileUrl': uploadedUrl ?? savedText,
    };
  }

  Future<void> _pickAndUploadDocument(String documentType) async {
    try {
      final picked = await _picker.pickImage(
        source: ImageSource.gallery,
        imageQuality: 82,
        maxWidth: 1800,
      );
      if (picked == null) return;
      setState(() {
        uploadingDocuments.add(documentType);
        error = null;
        localImagePaths[documentType] = picked.path;
      });

      final api = ref.read(apiClientProvider);
      final response = await api.uploadFile(
        '/media/upload',
        filePath: picked.path,
      );
      final data = _map(response['data']);
      final url = '${data['url'] ?? ''}';
      if (url.trim().isEmpty) {
        throw Exception('Upload failed. Please select another image.');
      }
      if (!mounted) return;
      setState(() {
        uploadedFiles[documentType] = api.absoluteUrl(url);
      });
    } catch (err) {
      if (!mounted) return;
      setState(() => error = _friendlyError(err));
    } finally {
      if (mounted) {
        setState(() => uploadingDocuments.remove(documentType));
      }
    }
  }

  void _hydratePartnerFields(Map<String, dynamic> partner) {
    final savedName = '${partner['name'] ?? ''}'.trim();
    final savedEmail = '${partner['email'] ?? ''}'.trim();
    if (savedName.isNotEmpty) name.text = savedName;
    if (savedEmail.isNotEmpty) email.text = savedEmail;
  }

  void _hydrateVehicleFields(Map<String, dynamic> vehicle) {
    final savedVehicleType = '${vehicle['vehicleType'] ?? ''}'.trim();
    final savedVehicleNumber = '${vehicle['vehicleNumber'] ?? ''}'.trim();
    final savedLicenseNumber = '${vehicle['licenseNumber'] ?? ''}'.trim();
    final savedInsuranceNumber = '${vehicle['insuranceNumber'] ?? ''}'.trim();
    if (savedVehicleType.isNotEmpty) vehicleType.text = savedVehicleType;
    if (savedVehicleNumber.isNotEmpty) vehicleNumber.text = savedVehicleNumber;
    if (savedLicenseNumber.isNotEmpty) drivingLicense.text = savedLicenseNumber;
    if (savedInsuranceNumber.isNotEmpty) insurance.text = savedInsuranceNumber;
  }

  void _hydrateDocumentFields(List<Object?> documents) {
    final controllerByType = <String, TextEditingController>{
      'AADHAAR': aadhaar,
      'PAN': pan,
      'DRIVING_LICENSE': drivingLicense,
      'VEHICLE_RC': rc,
      'VEHICLE_INSURANCE': insurance,
      'PUC': puc,
      'BANK_UPI': bankUpi,
      'PROFILE_PHOTO': profilePhoto,
      'ADDRESS_PROOF': addressProof,
      'EMERGENCY_CONTACT': emergencyContact,
    };
    final nextUploadedFiles = Map<String, String>.from(uploadedFiles);
    var nextFoodHandling = foodHandling;
    var nextAppConsent = appConsent;

    for (final rawDocument in documents) {
      final document = _map(rawDocument);
      final type = '${document['documentType'] ?? ''}'.toUpperCase();
      final documentNumber = '${document['documentNumber'] ?? ''}'.trim();
      final fileUrl = '${document['fileUrl'] ?? ''}'.trim();
      final controller = controllerByType[type];
      if (controller != null && documentNumber.isNotEmpty) {
        controller.text = documentNumber;
      }
      if (fileUrl.isNotEmpty) {
        nextUploadedFiles[type] = ref
            .read(apiClientProvider)
            .absoluteUrl(fileUrl);
      }
      if (type == 'FOOD_HANDLING' && documentNumber.isNotEmpty) {
        nextFoodHandling = true;
      }
      if (type == 'APP_CONSENT' && documentNumber.isNotEmpty) {
        nextAppConsent = true;
      }
    }

    uploadedFiles
      ..clear()
      ..addAll(nextUploadedFiles);
    foodHandling = nextFoodHandling;
    appConsent = nextAppConsent;
  }
}

Map<String, dynamic> _map(Object? value) =>
    value is Map ? Map<String, dynamic>.from(value) : {};
List<Object?> _list(Object? value) =>
    value is List ? value.cast<Object?>() : const [];

String _friendlyError(Object error) {
  if (error is DioException) {
    final data = error.response?.data;
    if (data is Map && data['message'] != null) {
      return '${data['message']}';
    }
    if (error.response?.statusCode == 404) {
      return 'Partner verification is not available on the server yet.';
    }
    if (error.type == DioExceptionType.connectionError ||
        error.type == DioExceptionType.connectionTimeout ||
        error.type == DioExceptionType.receiveTimeout) {
      return 'Unable to connect to server.';
    }
  }
  final text = error.toString().replaceFirst('Exception: ', '');
  if (text.contains('SocketException') || text.contains('Connection')) {
    return 'Unable to connect to server.';
  }
  return text;
}
