const Agenda = require ('../models/Agenda');

  const registrarAgenda = async (req, res) => {
    try {
      const { ...datosAgenda } = req.body;


      const nuevaAgenda = new Agenda({
        ...datosAgenda
      });

      const agendaGuardada = await nuevaAgenda.save();

      res.status(201).json({
        mensaje: 'Agenda registrada correctamente',
        agenda: agendaGuardada,
      });

    } catch (error) {
      console.error('Error al crear agenda y domicilio:', error);
      res.status(500).json({ mensaje: 'Hubo un error al crear la agenda y domicilio' });
    }
  };
  // contralador para guardar agendas importadas
  const importarAgenda = async(req, res) => {
  }
  // Controlador para obtener todas las agendas paginadas y filtradas
  const obtenerAgendas1 = async (req, res) => {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 40000;
      const skip = (page - 1) * limit;

      // Construir objeto de búsqueda basado en los filtros
      const query = {};

      if (req.query.coordinador) {
        // Búsqueda insensible a mayúsculas/minúsculas
        query.coordinador = new RegExp(req.query.coordinador, 'i');
      }

      if (req.query.semana) {
        query.semana = req.query.semana;
      }

      if (req.query.codigo) {
        query.codigo = req.query.codigo;
      }

      if (req.query.codigoReportado) {
        query.codigoReportado = req.query.codigoReportado;
      }

      if (req.query.estado) {
        if (req.query.estado === 'reportado') {
          query.reportado = true;
        } else if (req.query.estado === 'no reportado') {
          query.reportado = false;
        }
      }

      // Filtro por rango de fechas
      if (req.query.fechaInicio || req.query.fechaFin) {
        query.fecha = {};
        if (req.query.fechaInicio) {
          query.fecha.$gte = new Date(req.query.fechaInicio);
        }
        if (req.query.fechaFin) {
          // Para incluir todo el día de la fecha fin, sumamos un día o comparamos hasta el final
          const fFin = new Date(req.query.fechaFin);
          fFin.setUTCHours(23, 59, 59, 999);
          query.fecha.$lte = fFin;
        }
      }

      if (req.query.mes) {
        const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
        const mesIndex = meses.indexOf(req.query.mes.toLowerCase()) + 1;
        if (mesIndex > 0) {
          query.$expr = { $eq: [{ $month: "$fecha" }, mesIndex] };
        }
      }

      // TODO: Filtros de dia requerirían agregaciones complejas con $dayOfWeek 
      // si se envían como strings en español, por ahora ese se sigue filtrando en el frontend.

      const projection = {
        _id: 1,
        semana: 1, 
        coordinador:1,
        fecha: 1,
        hora: 1,
        actividad: 1,
        codigo:1,
        codigoReportado: 1,
        actividadReportada: 1,
        reportado: 1,
        horaReporte: 1,
        horaCierre: 1,
        traslado: 1,
        kmRecorrido: 1,
        cumplimientoAgenda: 1,
        domicilio: 1,
        acordeObjetivo: 1
      };

      const [agendas, total] = await Promise.all([
        Agenda.find(query, projection)
          .sort({ fecha: 1, hora: 1 })
          .skip(skip)
          .limit(limit)
          .lean(),
          
        Agenda.countDocuments(query)
      ]);

      res.status(200).json({
        agendas,
        total,
        totalPages: Math.ceil(total / limit),
        currentPage: page
      });
    } catch (error) {
      console.error('Error al obtener agendas:', error);
      res.status(500).json({ mensaje: 'Hubo un error al obtener las agendas' });
    }
  };

  // Controlador para obtener todas las agendas
  const obtenerAgenda = async (req, res) => {
    try {
      const agendas = await Agenda.find()
        .sort({ fecha: 1, hora: 1 })
        .lean();

      res.status(200).json(agendas);
    } catch (error) {
      console.error('Error al obtener agendas:', error);
      res.status(500).json({ mensaje: 'Hubo un error al obtener las agendas' });
    }
  };

  const actualizarAgenda = async (req, res) => {
      console.info('Seguimiento Agenda');

      try {
          const { id } = req.params;
          const { fecha, hora, domicilio, codigo, codigoReportado, actividadReportada, reportado, horaReporte, horaCierre, cumplimientoAgenda, kmRecorrido, acordeObjetivo, resultado } = req.body;

          const agendaActualizada = await Agenda.findByIdAndUpdate(
              id,
              { fecha, hora, domicilio, codigo, codigoReportado, actividadReportada, reportado, horaReporte, horaCierre, cumplimientoAgenda, kmRecorrido, acordeObjetivo, resultado },
              { new: true }
          );

          if (!agendaActualizada) {
              return res.status(404).json({ msg: 'No se ha registrado esta agenda.' });
          }

          res.json(agendaActualizada);
      } catch (error) {
          console.error('Error al actualizar la agenda:', error);
          res.status(500).send('Hubo un error');
      }
  };

  const eliminarAgenda = async (req, res) => {
    try {
      const { id } = req.params;

      // Buscar la agenda por ID
      const agenda = await Agenda.findById(id);

      if (!agenda) {
        return res.status(404).json({ mensaje: 'Agenda no encontrada' });
      }

      // Eliminar la agenda
      await Agenda.findByIdAndDelete(id);

      res.status(200).json({ mensaje: 'Agenda eliminada correctamente' });
    } catch (error) {
      console.error('Error al eliminar la agenda:', error);
      res.status(500).json({ mensaje: 'Hubo un error al eliminar la agenda' });
    }
  };

  //cops

  const obtenerAgendas = async (req, res) => {
    try {
      let agendas;

      if (req.user.rol === 'coordinador') {
        // Filtrar solo las del coordinador logueado
        agendas = await Agenda.find({ coordinador: req.user.usuario })
          .sort({ fecha: 1, hora: 1 })
          .lean();
      } else {
        // admin y sup ven todo
        agendas = await Agenda.find()
          .sort({ fecha: 1, hora: 1 })
          .lean();
      }

      res.status(200).json(agendas);
    } catch (error) {
      res.status(500).json({ mensaje: 'Error al obtener agendas', error });
    }
  };


module.exports = {
    registrarAgenda,
    obtenerAgenda,
    actualizarAgenda,
    eliminarAgenda,
    obtenerAgendas1,
    importarAgenda,
    obtenerAgendas
}
