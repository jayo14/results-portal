from rest_framework import serializers

from .models import User


class UserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False, allow_blank=False)
    role_display = serializers.CharField(source="get_role_display", read_only=True)
    department_name = serializers.CharField(source="department.name", read_only=True, default=None)
    college = serializers.CharField(source="department.college", read_only=True, default="")
    programme = serializers.CharField(source="department.programme", read_only=True, default="")

    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "identifier",
            "email",
            "first_name",
            "last_name",
            "role",
            "role_display",
            "level",
            "department",
            "department_name",
            "college",
            "programme",
            "is_active",
            "password",
        )
        read_only_fields = ("id",)

    def create(self, validated_data):
        password = validated_data.pop("password", None)
        user = User(**validated_data)
        user.set_password(password or "ChangeMe123!")
        user.save()
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            instance.set_password(password)
        instance.save()
        return instance


class LoginSerializer(serializers.Serializer):
    identifier = serializers.CharField()
    password = serializers.CharField(write_only=True)


class MeSerializer(serializers.ModelSerializer):
    role_display = serializers.CharField(source="get_role_display", read_only=True)
    department_name = serializers.CharField(source="department.name", read_only=True, default=None)
    college = serializers.CharField(source="department.college", read_only=True, default="")
    programme = serializers.CharField(source="department.programme", read_only=True, default="")

    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "identifier",
            "email",
            "first_name",
            "last_name",
            "role",
            "role_display",
            "level",
            "department",
            "department_name",
            "college",
            "programme",
        )


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, min_length=6)


class ForgotPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField()


class ResetPasswordSerializer(serializers.Serializer):
    token = serializers.CharField()
    new_password = serializers.CharField(write_only=True, min_length=6)