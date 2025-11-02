const Joi = require('joi');

const applicationSchema = Joi.object({
    job_id: Joi.string().uuid().required(),
});

const statusUpdateSchema = Joi.object({
    status: Joi.string()
        .valid('applied', 'screening', 'interview', 'offer', 'rejected', 'hired')
        .required(),
});

const validateApplication = (req, res, next) => {
    const { error } = applicationSchema.validate(req.body);
    if (error) {
        return res.status(400).json({ message: error.details[0].message });
    }
    next();
};

const validateStatusUpdate = (req, res, next) => {
    const { error } = statusUpdateSchema.validate(req.body);
    if (error) {
        return res.status(400).json({ message: error.details[0].message });
    }
    next();
};

module.exports = {
    validateApplication,
    validateStatusUpdate,
    applicationSchema,
    statusUpdateSchema,
};
