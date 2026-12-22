import 'package:flutter/material.dart';

class PolicyConsentGate extends StatefulWidget {
  final bool requiresAcceptance;
  final Widget child;

  const PolicyConsentGate({
    super.key,
    required this.requiresAcceptance,
    required this.child,
  });

  @override
  State<PolicyConsentGate> createState() => _PolicyConsentGateState();
}

class _PolicyConsentGateState extends State<PolicyConsentGate> {
  final _scrollController = ScrollController();
  bool _reachedEnd = false;

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  void _checkEnd(ScrollMetrics metrics) {
    if (!_reachedEnd && metrics.extentAfter <= 1) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && !_reachedEnd) setState(() => _reachedEnd = true);
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    if (!widget.requiresAcceptance) return widget.child;
    return Column(
      children: [
        Expanded(
          child: NotificationListener<ScrollMetricsNotification>(
            onNotification: (notification) {
              if (notification.depth == 0) _checkEnd(notification.metrics);
              return false;
            },
            child: NotificationListener<ScrollNotification>(
              onNotification: (notification) {
                if (notification.depth == 0) _checkEnd(notification.metrics);
                return false;
              },
              child: PrimaryScrollController(
                controller: _scrollController,
                child: Scrollbar(
                  controller: _scrollController,
                  thumbVisibility: true,
                  trackVisibility: true,
                  interactive: true,
                  child: widget.child,
                ),
              ),
            ),
          ),
        ),
        SafeArea(
          top: false,
          minimum: const EdgeInsets.all(16),
          child: SizedBox(
            width: double.infinity,
            height: 48,
            child: ElevatedButton(
              onPressed: _reachedEnd
                  ? () => Navigator.of(context).pop(true)
                  : null,
              child: const Text('Accept'),
            ),
          ),
        ),
      ],
    );
  }
}
