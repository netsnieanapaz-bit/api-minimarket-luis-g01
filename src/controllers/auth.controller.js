import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { buscarPorUsuario } from "../models/usuario.model.js";

export const login = async (req, res, next) => {
  try {
    const { usuario, password } = req.body ?? {};

    if (
      typeof usuario !== "string" ||
      typeof password !== "string" ||
      !usuario.trim() ||
      !password
    ) {
      return res.status(400).json({
        error: "Debe proporcionar usuario y password",
      });
    }

    const user = await buscarPorUsuario(usuario.trim());

    if (!user) {
      return res.status(401).json({
        error: "Credenciales inválidas",
      });
    }

    const passwordValida = await bcrypt.compare(password, user.password_hash);

    if (!passwordValida) {
      return res.status(401).json({
        error: "Credenciales inválidas",
      });
    }

    const payload = {
      id: user.id,
      usuario: user.usuario,
      rol: user.rol,
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES || "2h",
    });

    return res.json({
      token,
      usuario: {
        id: user.id,
        usuario: user.usuario,
        nombre: user.nombre,
        rol: user.rol,
      },
    });
  } catch (error) {
    return next(error);
  }
};
