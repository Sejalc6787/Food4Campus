import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/storage/session_store.dart';
import '../../../shared/widgets/section_card.dart';
import '../../../shared/widgets/legal_links.dart';
import '../../dashboard/data/delivery_repository.dart';
import '../../auth/presentation/login_screen.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});
  static const route = '/profile';

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final partner = ref.watch(deliveryStateProvider).partner;
    return Scaffold(
      appBar: AppBar(title: const Text('Profile')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          SectionCard(
            child: Column(
              children: [
                const CircleAvatar(
                  radius: 36,
                  child: Icon(Icons.person, size: 42),
                ),
                const SizedBox(height: 12),
                Text(
                  partner.name,
                  style: Theme.of(
                    context,
                  ).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w900),
                ),
                Text(partner.phone),
                const SizedBox(height: 8),
                Text(
                  partner.isVerified
                      ? 'Verified delivery partner'
                      : 'Verification pending',
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          const LegalLinks(),
          const SizedBox(height: 12),
          OutlinedButton.icon(
            onPressed: () async {
              await ref.read(sessionStoreProvider).clear();
              if (context.mounted) context.go(LoginScreen.route);
            },
            icon: const Icon(Icons.logout),
            label: const Text('Logout'),
          ),
        ],
      ),
    );
  }
}
