/// OTP Send Response Model
class OtpSendResponse {
  final bool sent;
  final int? expiresIn;
  final String? message;

  const OtpSendResponse({
    required this.sent,
    this.expiresIn,
    this.message,
  });

  factory OtpSendResponse.fromJson(Map<String, dynamic> json) {
    return OtpSendResponse(
      sent: json['sent'] as bool? ?? true,
      expiresIn: json['expiresIn'] as int?,
      message: json['message'] as String?,
    );
  }

  Map<String, dynamic> toJson() => {
        'sent': sent,
        'expiresIn': expiresIn,
        'message': message,
      };
}
